# ADR-002: Manejo de stock con decremento duro en Productos y rollback explícito desde Órdenes

- **Status**: Accepted
- **Date**: 2026-05-26
- **Related**: [[ADR-001]] (modelo Order + Fulfillment), [[ADR-003]] (idempotencia/saga del checkout)

## Context

El servicio de Órdenes orquesta el checkout. Para garantizar el CA 4 de "Checkout e inicio de pago" del enunciado (*"dos usuarios tienen el último item disponible (...) cuando ambos inician el checkout simultáneamente, solo uno de los dos completa la compra exitosamente"*) tiene que apropiarse del stock de cada item **antes** de pedir el pago al gateway. De lo contrario, dos checkouts podrían pasar por la validación de stock disponible y luego ambos cobrarle al cliente.

El stock vive en el servicio de **Productos**, no en Órdenes. Productos es el único dueño de la cuenta de unidades disponibles de cada producto. Órdenes solo puede pedirle a Productos que retenga / reserve / decremente lo que va a vender.

Hay dos familias de mecanismos para esto:

1. **Reserva con TTL del lado de Productos**: Productos guarda reservas con una fecha de expiración. Si Órdenes confirma, la reserva se "consume". Si nadie confirma, Productos la libera sola al vencer el TTL.
2. **Decremento duro + rollback explícito**: Productos solo expone `bloquear(items)` y `liberar(items)`. Toda la responsabilidad de liberar lo no confirmado queda en Órdenes (en éxito tardío, en falla, en TTL, en crash y recuperación).

Ambas son válidas y comunes en la industria. La elección impacta qué tan resiliente y simple es cada servicio.

## Decision

Adoptamos **decremento duro en Productos + rollback explícito desde Órdenes**.

- Productos expone una API mínima para Órdenes:
  - `lock(order_id, items)` — descuenta del stock disponible las unidades pedidas y registra que están "bloqueadas por la order_id X". **Es idempotente por `order_id`**: si Productos ya bloqueó para ese `order_id`, devuelve OK sin tocar el stock.
  - `release(order_id)` — devuelve al stock disponible las unidades previamente bloqueadas por la order_id X. **Es idempotente por `order_id`**: si nunca se bloqueó o ya se liberó, es no-op.
- Productos **no** mantiene timers propios. No tiene noción de "expiración de reserva".
- Órdenes asume toda la responsabilidad de pedir el `release` cuando corresponda:
  - Cuando Pagos notifica `REJECTED`.
  - Cuando el TTL de órdenes `PENDING` vence (ver [[ADR-004]]).
  - Cuando, eventualmente, el comprador cancela.
  - Cuando, al recuperarse de un crash, encuentra órdenes "huérfanas" con stock bloqueado.

## Alternatives considered

### Alternativa A — Reserva con TTL del lado de Productos

Productos guarda `(reservation_id, items, expires_at)` y un proceso interno libera reservas vencidas.

- **Por qué se descartó**: distribuye el TTL en dos servicios (Productos lo tiene; Órdenes también lo necesita para cancelar la orden y notificar al usuario), generando dos relojes que pueden desincronizarse. Aumenta la complejidad de Productos. La opción adoptada concentra el ciclo de vida del bloqueo en Órdenes, lo que se alinea con que Órdenes es el orquestador del checkout.

### Alternativa B — Stock optimista (compare-and-swap)

Productos expone solo `decrement(product_id, qty, expected_version)` y Órdenes hace el cálculo sin "bloqueo previo". Si dos checkouts compiten por el último item, uno gana y el otro recibe conflicto.

- **Por qué se descartó**: deja el descuento ocurriendo en el momento del pago, no antes. Si el pago tarda (sesión Stripe abierta varios minutos), otro comprador podría comprar el item mientras tanto. No cumple el CA 4 de manera robusta.

## Consequences

### Positivas

- Productos es simple: dos operaciones idempotentes, sin lógica temporal propia.
- Órdenes es el dueño completo del ciclo del checkout — el stock liberado es coherente con el estado de la orden.
- Permite usar el `order_id` como idempotency key natural en las llamadas a Productos, lo que se alinea con [[ADR-003]].
- El rollback explícito es auditable: queda registrado en `OrderStatusHistory` (`actor=order_service`, `reason=stock_released_after_rejected`).

### Negativas

- **Órdenes es un punto crítico**: si crashea con órdenes `PENDING` y nunca se levanta, el stock queda colgado indefinidamente. Mitigado por:
  - El cron de TTL ([[ADR-004]]) que escanea y libera al volver a estar el servicio en pie.
  - La idempotencia del `release` (puede llamarse N veces sin efectos negativos).
- La orquestación de errores (qué pasa si `release` falla) requiere estrategia explícita: retry con backoff, registro del intento, eventual alerta operativa. No es responsabilidad de Productos detectar el problema.
- Más llamadas de red durante un checkout fallido (decrement + release) que en la alternativa A (solo reservation, expira sola).

### Riesgos / TODOs

- **Contrato exacto con Productos pendiente de acordar con su equipo**: específicamente, si `lock` y `release` aceptan `order_id` como clave idempotente, o si necesitan otro mecanismo (ej. `reservation_id` propio). Si Productos prefiere no conocer el concepto de `order_id`, podemos derivar un id determinístico desde `order_id` (ej. `f"order:{order_id}"`).
- Definir comportamiento ante falla de `release`: ¿retry inmediato con backoff? ¿Encolar en una tabla de "compensaciones pendientes" que el cron reintente? Decisión a tomar al implementar.
- Operacionalmente, los integrantes de soporte deben saber cómo identificar stock "colgado" en producción (ej. una query que muestre órdenes `PENDING` viejas que aún no fueron purgadas).

# ADR-005: Checkout sin resume, sin cancelación manual, sin TTL propio

- **Status**: Accepted
- **Date**: 2026-06-21
- **Related**: [[ADR-002]] (contrato idempotente con Productos), [[ADR-003]] (supersede el mecanismo de resume), [[ADR-004]] (supersede el TTL job)

## Context

Surgió la necesidad de que el buyer pudiera cancelar una orden `PENDING` colgada (por ejemplo, por una falla de Pagos durante el checkout). Al diseñar ese endpoint se encontró un race de fondo: si el buyer cancela una orden mientras su sesión de Stripe sigue viva, y el pago se completa de todas formas, llega un callback `CONFIRMED` tardío sobre una orden ya `CANCELLED`. El guard de `handle_payment_callback` no contemplaba ese estado.

Al investigar, se confirmó que ese mismo race **ya existía** independientemente de la cancelación manual: el TTL job (`OrderExpiryService`, [[ADR-004]]) cancela órdenes `PENDING` vencidas cada `TTL_PENDING_SECONDS` (15 min por default) y pega el mismo problema si Pagos confirma después de ese vencimiento. La cancelación manual solo acortaba la ventana de minutos a potencialmente segundos.

En vez de parchear el guard caso por caso, se decidió repensar el modelo de fondo:

1. **El FRONT ya resuelve la deduplicación de submits**: el botón de checkout redirige al comprador a Pagos; si vuelve atrás, el FRONT lo lleva al detalle de la orden, no de nuevo al formulario de checkout. El mecanismo de "una orden activa por buyer + resume" que usábamos para esto en el backend ([[ADR-003]]) deja de ser necesario.
2. **Stripe ya maneja el vencimiento de sus propias sesiones**, y Pagos ya se comprometió a notificarlo reusando el callback existente (`docs/contract-payments-callback.md`, que ya advertía: "sin esta notificación, la orden queda indefinidamente en PENDING"). El TTL job propio deja de tener motivo de existir.
3. Si ambos puntos se sostienen, el único camino para que una orden deje `PENDING` es el callback de Pagos (`CONFIRMED`/`REJECTED`) o un rollback inmediato nuestro si algo falla durante el checkout. **No hace falta cancelación manual del buyer en absoluto** — se elimina del diseño, y con ella el race que la motivó.

## Decision

Se adoptan cuatro cambios, todos en el servicio de Órdenes:

### 1. `POST /orders/checkout` siempre crea una orden nueva

Se elimina el lookup de "orden activa del buyer" y el branch de resume. Cada llamada crea una orden, intenta el lock de stock y la sesión de pago desde cero. Como consecuencia, se elimina el índice único `uniq_buyer_active_order` — un buyer puede tener varias órdenes `PENDING` simultáneas.

### 2. Rollback simétrico ante cualquier falla externa durante el checkout

Ya existía para el lock de stock (`ConflictError` o `ServiceUnavailableError` → `reject_order` + re-raise). Se extiende a la creación de la sesión de pago: si `create_checkout_session` falla, se libera el stock y se rechaza la orden (`REJECTED`, actor `PAYMENT_SERVICE`) antes de re-lanzar. Con esto, `PENDING` pasa a significar una sola cosa sin ambigüedad: "lock concretado y sesión de pago creada con éxito, esperando al comprador".

**Excepción deliberada**: `request_payment_link_for_order` (pedir de nuevo el link de una orden ya `PENDING`) **no** hace este rollback. La orden ya tiene una sesión válida del checkout original; una falla al *repedir* el link no implica que esa sesión esté muerta, y cancelar ahí arriesga destruir una orden pagable por un hiccup transitorio de red.

### 3. Tope de órdenes `PENDING` simultáneas por buyer

Sin resume ni cancelación manual, nada impide que un buyer abandone múltiples checkouts y acumule stock reservado sin límite. Se agrega `MAX_PENDING_ORDERS_PER_BUYER` (default `5`), chequeado en `checkout()` antes de crear la orden.

### 4. Eliminación del TTL propio y de la cancelación manual

Se borra `OrderExpiryService`, el purge loop del lifespan, la config asociada (`TTL_PENDING_SECONDS`, `PURGE_INTERVAL_SECONDS`) y el método `Order.advance_to_cancelled()` (queda sin caller). No se construye ningún endpoint de cancelación manual.

**Para pagar una orden `PENDING` específica** se agrega `POST /orders/{order_id}/checkout`, que solo llama a Pagos (el stock ya está lockeado).

## Alternatives considered

### Mantener cancelación manual + mitigar el race con logging

Generalizar el guard de `handle_payment_callback` a `if status != PENDING: return`, y loguear el caso de `CONFIRMED` tardío sobre `CANCELLED` para revisión manual. Se descartó porque no resuelve el problema de fondo (plata cobrada sobre una orden cancelada) — solo lo hace visible. Eliminar la cancelación manual quita el problema de raíz en vez de mitigarlo.

### Permitir múltiples órdenes con Idempotency-Key

Alternativa para resolver la deduplicación de retries sin depender de la disciplina de navegación del FRONT: el FRONT genera un UUID por intento de checkout y lo reenvía en cada retry. Es una de las tres opciones que [[ADR-003]] ya había evaluado originalmente. Se descartó por ahora porque agrega un campo nuevo al contrato con el FRONT y la garantía de navegación (redirect a Pagos, sin botón de checkout para re-tocar) ya cubre el caso real. Si en el futuro el FRONT necesita reintentar el `POST /orders/checkout` antes de recibir respuesta (timeout ambiguo), esta alternativa habría que revisitarla.

## Consequences

### Positivas

- `PENDING` tiene un significado único y verificable: lock + sesión de pago exitosos.
- Se eliminan ~150 líneas de infraestructura (TTL job, lifespan loop, config, índice único, branch de resume).
- El race de pago tardío sobre orden cancelada desaparece por construcción: no hay cancelación manual, y el TTL (otra fuente del mismo race) también desaparece.

### Riesgos aceptados, sin solución en este ADR

- **El FRONT pasa a ser responsable de no duplicar submits.** Si el `POST /orders/checkout` falla por timeout antes de que el FRONT reciba `order_id` y redirija, un reintento manual del comprador crea una segunda orden con su propio lock y su propia sesión de pago. Antes esto quedaba absorbido por "una orden activa por buyer".
- **Sin TTL propio, todo depende de que Pagos notifique el vencimiento de sesión vía `REJECTED`.** Si esa notificación nunca llega (bug, webhook perdido), la orden y su stock quedan colgados para siempre, sin red de seguridad nuestra. Mitigado parcialmente por el tope de pendientes (acota el daño a un buyer, no lo elimina).
- **Un buyer en el tope de pendientes no tiene salida propia** — tiene que esperar a que Stripe expire alguna sesión vieja (gestionado por Pagos, sin SLA conocido de nuestro lado) para poder iniciar un checkout nuevo.
- **Timeout ambiguo en `create_checkout_session` durante el checkout inicial**: si la llamada falla por error de conexión (no por un 4xx/5xx explícito de Pagos), no sabemos con certeza si la sesión se creó del otro lado. Rechazamos la orden igual (mismo criterio que ya se aplicó al lock de stock) — si la sesión sí se hubiera creado, queda huérfana. Es el mismo tipo de riesgo ya aceptado para Productos, aplicado ahora también a Pagos.
- **Preexistente, sin cambios**: si llega un `CONFIRMED` tardío sobre una orden ya `REJECTED` (por cualquiera de los rollbacks automáticos), el guard de `handle_payment_callback` lo ignora en silencio, igual que ya hacía antes de este ADR. No se agregó logging para este caso porque no involucra cancelación manual.

## Confirmado con el equipo de Pagos (2026-06-21)

- El callback de vencimiento de sesión reusa `result: "REJECTED"` del contrato existente — no hay un valor nuevo.
- `create_checkout_session` sigue siendo idempotente por `order_id` también en el retry (`request_payment_link_for_order`), no solo en la creación inicial.

Ambos puntos estaban anotados como deuda externa al cerrar este ADR; el equipo de Pagos los confirmó el mismo día, así que los riesgos de las dos últimas filas de "Riesgos aceptados" (timeout ambiguo y coexistencia de sesiones) quedan acotados a la ambigüedad de red, no a una duda de contrato.

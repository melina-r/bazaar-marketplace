# ADR-003: Idempotencia del checkout vía saga con estado persistido

- **Status**: Accepted (revisado 2026-05-31, 2026-06-19 — ver sección Revisión al final). **Superseded parcialmente por [[ADR-005]] el 2026-06-21**: el mecanismo de resume descrito acá ("buscar la orden activa y reusarla") ya no aplica — cada `POST /orders/checkout` crea una orden nueva. El resto del documento (idempotencia de Productos/Pagos por `order_id`, multi-vendor) sigue vigente.
- **Date**: 2026-05-26
- **Related**: [[ADR-002]] (contrato idempotente con Productos)

## Context

El criterio de aceptación CA 5 de "Checkout e inicio de pago" del enunciado exige que, ante un error de red durante el checkout, **el reintento no genere dos cobros**. Los requisitos no funcionales refuerzan que las operaciones donde duplicar tiene consecuencias graves (cobrar dos veces, descontar stock, crear dos órdenes) deben ser idempotentes.

El flujo del checkout en el servicio de Órdenes involucra **múltiples side-effects** en distintos servicios externos:

1. Leer carrito (Carrito).
2. Decrementar stock (Productos, ver [[ADR-002]]).
3. Crear la orden en BD.
4. Pedir link de pago (Pagos).
5. Devolver el link al FRONT.

Cualquier falla parcial (red caída, crash de Órdenes, timeout) puede dejar el sistema en un estado intermedio. El FRONT reintentará. La pregunta es **cómo asegurar que el reintento no genere efectos duplicados**.

Tres mecanismos de uso común:

- **Header `Idempotency-Key`** (estilo Stripe): el cliente envía un UUID que Órdenes usa para deduplicar.
- **Hash del carrito + user_id**: Órdenes deriva una key del contenido del request, sin participación del cliente.
- **Idempotencia por estado de negocio**: la regla "una orden activa por usuario" usada como mecanismo de deduplicación natural.

Adicionalmente, las llamadas downstream (a Productos, a Pagos) tienen su propio problema de idempotencia que se resuelve aguas abajo: Pagos ya planea guardar `order_id → session_id` para no crear dos sesiones Stripe para la misma orden.

## Decision

Adoptamos un **modelo de saga con estado persistido en la propia entidad Order**. Cada side-effect significativo se precede de un cambio de estado que registra la intención, y se sucede de otro que registra el resultado. El estado actual de la orden indica exactamente en qué paso quedó un checkout interrumpido, y el reintento retoma desde ahí.

### Máquina de estados internos del checkout

```
INITIATED
   ↓
STOCK_LOCK_PENDING
   ↓
STOCK_LOCKED
   ↓
PAYMENT_LINK_PENDING
   ↓
PENDING                              ← link de Stripe disponible, expuesto al exterior
   ↓ (callback de Pagos)
CONFIRMED  /  REJECTED
```

Los estados `INITIATED`, `STOCK_LOCK_PENDING`, `STOCK_LOCKED` y `PAYMENT_LINK_PENDING` son **internos** y no se exponen en la API pública (el FRONT solo conoce desde `PENDING` en adelante).

### Política frente a un segundo `POST /orders/checkout` del mismo usuario

Antes de crear una nueva orden, Órdenes busca si hay alguna orden activa del mismo `buyer_id`. Si la encuentra, **retoma el paso correspondiente** en lugar de crear una nueva:

| Estado encontrado | Acción |
|---|---|
| `INITIATED` | Continuar: llamar a Productos para bloquear stock y avanzar. |
| `STOCK_LOCK_PENDING` | Re-llamar a `lock(order_id, items)` (idempotente por [[ADR-002]]) y avanzar. |
| `STOCK_LOCKED` | Pedir link a Pagos (idempotente por `order_id` aguas abajo) y avanzar. |
| `PAYMENT_LINK_PENDING` | Re-pedir link a Pagos y avanzar. |
| `PENDING` | Llamar a Pagos `create_session(order_id, ...)` (idempotente — devuelve el mismo link) y retornarlo al FRONT. |

### Idempotencia operacional aguas abajo

Cada side-effect downstream debe ser idempotente usando el `order_id` como clave natural:

- Productos: `lock(order_id, items)` y `release(order_id)` son no-op si ya fueron aplicadas para ese `order_id`.
- Pagos: `create_session(order_id, ...)` devuelve la misma session si ya fue creada para ese `order_id`.

### Defensas adicionales

**Carrito cambió entre intentos** (Juan inicia checkout, abandona, agrega items al carrito, vuelve a hacer checkout): política **conservadora** — devolver el link de la orden vieja. Si el comprador quiere comprar el carrito actualizado, debe cancelar la orden activa anterior (o esperar el TTL). Política amable (cancelar la vieja y crear una nueva con los items actualizados) queda como mejora futura si UX lo pide.

**Doble-click / race condition** (dos POSTs simultáneos del mismo usuario): **partial unique index** en Postgres sobre `(buyer_id) WHERE status IN ('INITIATED', 'STOCK_LOCK_PENDING', 'STOCK_LOCKED', 'PAYMENT_LINK_PENDING', 'PENDING')`. Solo uno de los dos INSERT puede triunfar; el otro recibe `IntegrityError` y reintenta el flujo como "ya hay activa, devuelvo la existente".

**Auditoría**: todas las transiciones de la saga (incluyendo las internas pre-`PENDING`) se persisten en `OrderStatusHistory` con `actor_type=order_service`. Esto permite que en producción, ante una orden problemática, podamos reconstruir exactamente en qué paso quedó.

> **Nota** (2026-05-30): el campo `reason` fue eliminado de `OrderStatusHistory` (sin CA en el enunciado). El campo `payment_session_id` también fue eliminado de `Order` — Pagos gestiona internamente el session_id de Stripe y nos llama con `order_id` en el path del callback.

## Alternatives considered

### Alternativa A — Header `Idempotency-Key` (estilo Stripe)

El FRONT genera un UUID por intento de checkout y lo envía en `Idempotency-Key`. Órdenes guarda `(key, user_id, request_hash, order_id, response_body)` con TTL de ~24h. Misma key → devolver response cacheada.

- **Por qué se descartó (como mecanismo único)**: depende fuertemente de que el cliente lo implemente correctamente — un FRONT que genera UUID nuevo en cada retry pierde la protección. Adicionalmente, no resuelve el caso de un único `POST` que crashea internamente en Órdenes a mitad del flujo (no hay reintento del cliente involucrado, solo recuperación del propio Órdenes).

### Alternativa B — Hash del carrito + user_id

Órdenes deriva la idempotency key como `hash(user_id + cart_id + items)`. Sin participación del cliente.

- **Por qué se descartó**: el carrito puede cambiar entre el primer intento (que falló de forma visible) y el segundo intento (que el cliente lanza con el carrito ya editado). En ese caso, los dos requests se ven como distintos pero ambos quieren "el último checkout del usuario", duplicando órdenes y bloqueos de stock.

### Alternativa C — "Una orden activa por usuario" como única defensa

Sin máquina de estados explícita: solo la regla de negocio "no puede haber dos órdenes activas del mismo usuario". El segundo POST encuentra la activa y devuelve su link.

- **Por qué se descartó (como mecanismo único)**: solo cubre el caso "el primer intento llegó a crear la orden en BD". Si el primer intento crasheó **antes** de persistir (ej. mientras bloqueaba stock en Productos), no hay nada que devolver — se intenta de nuevo y se duplican efectos en Productos. La saga con estado persistido cubre este gap creando la orden en `INITIATED` **antes** de cualquier side-effect.

### Comparación

La opción adoptada **incorpora la regla "una activa por usuario"** (vía el partial unique index) pero la complementa con la máquina de estados que sí cubre los gaps de A, B y C. No descarta agregar un header `Idempotency-Key` a futuro si se necesita defensa adicional contra duplicación de requests por parte del FRONT — la saga y el header son ortogonales y pueden coexistir.

## Consequences

### Positivas

- Robustez ante fallas en cualquier punto del flujo (red, Productos, Pagos, crash de Órdenes).
- No depende de implementaciones correctas de clientes externos (FRONT, otros consumidores futuros de la API).
- La historia de la saga queda persistida en `OrderStatusHistory`, lo que da herramientas de diagnóstico clave para producción.
- Se alinea con el patrón Saga que menciona la cátedra como expectativa para flujos críticos.
- El uso del `order_id` como idempotency key downstream (Productos, Pagos) simplifica los contratos con los otros servicios.

### Negativas

- Más estados que mantener en la entidad `Order`. La máquina de estados es más compleja que la que aparece en el enunciado a nivel UI (que solo conoce desde `PENDING`).
- El `partial unique index` requiere disciplina al modificar estados: cualquier estado nuevo que represente "orden activa" debe agregarse a la lista del índice.
- Aumenta levemente el costo de cada checkout (escrituras adicionales para registrar transiciones).
- El reintento "transparente" puede sorprender al usuario: dos POSTs iguales devuelven la misma respuesta, lo que es correcto pero requiere documentación clara en el contrato de la API.

### Riesgos / TODOs

- Decidir si el `partial unique index` se implementa via constraint declarativa (`CREATE UNIQUE INDEX ... WHERE status IN (...)` de Postgres) o via lock aplicativo. La forma nativa de Postgres es preferida.
- Definir TTL específico de las órdenes en estado pre-`PENDING` (probablemente menor que el TTL de `PENDING`, ya que estos estados no deberían persistir más que segundos).
- Política de qué pasa si un reintento encuentra una orden activa con items distintos al carrito actual está definida como "devolver el link viejo" pero conviene validar con producto / UX que sea la decisión correcta.
- Acordar con el equipo de Pagos el formato exacto de la idempotency key downstream (esperamos pasarles `order_id` directo, pero confirmar).

## Revisión — 2026-05-31: saga simplificada a un único estado

Durante la implementación del Plan 2 se simplificó la máquina de estados descrita arriba. La motivación: los servicios downstream (Productos y Pagos) son idempotentes por `order_id`, por lo que los estados intermedios (`STOCK_LOCK_PENDING`, `STOCK_LOCKED`, `PAYMENT_LINK_PENDING`) no aportaban corrección — solo evitaban re-llamadas que de todas formas serían no-ops.

**Estado resultante de la saga:**

```
PENDING   ← único estado activo; se commitea antes de cualquier llamada externa
  ↓ (callback de Pagos)
CONFIRMED  /  REJECTED
```

**Nuevo flujo de checkout:**
1. Buscar orden activa del buyer (`status = PENDING`). Si existe, retomar.
2. Si no existe: leer carrito, crear orden en `PENDING`, **commitear** (anchor para retries).
3. Llamar `lock_stock(order_id, items)` — idempotente, safe to retry.
4. Llamar `create_checkout_session(order_id, ...)` — idempotente, devuelve el mismo link.
5. Devolver `(order_id, payment_link)`.

**Por qué `INITIATED` también se eliminó**: el riesgo teórico de que llegara un callback `CONFIRMED` antes de que el checkout termine es imposible en la práctica — el usuario solo obtiene el link de pago al final de un checkout exitoso, y no puede pagar antes de tenerlo.

**Consecuencia en tests**: los tests de resume para estados intermedios (`test_checkout_resumes_from_stock_lock_pending_*`) se eliminaron. Los tests de resume válidos son:
- Primer intento falla en lock → orden queda en `PENDING` → segundo intento retoma y llama lock (idempotente).
- Primer intento falla en payments → orden queda en `PENDING` → segundo intento retoma y llama lock (no-op) + payments.
- Orden ya en `PENDING` (checkout exitoso previo) → retry llama lock + payments (ambos idempotentes) y devuelve el mismo link.

El partial unique index se redujo a `status = 'PENDING'`.

## Revisión — 2026-06-19: rechazo inmediato ante fallo de lock de stock

Se encontró un bug derivado de la simplificación anterior: "Primer intento falla en lock → orden queda en `PENDING` → segundo intento retoma" asumía que el buyer reintentaría, pero si nunca lo hace, la orden queda en `PENDING` indefinidamente — sin pasar a `REJECTED`, sin historial de por qué falló, y bloqueando una nueva compra del mismo buyer (el índice único de orden activa por `status = 'PENDING'` impide crear otra).

**Nuevo comportamiento**: cualquier falla de `lock_stock_for_order` — tanto `ConflictError` (409, stock insuficiente real) como `ServiceUnavailableError` (red/timeout/5xx de Productos) — rechaza la orden de inmediato (`Order.advance_to_rejected(OrderActorType.PRODUCTS_SERVICE)`) antes de re-lanzar la excepción al caller. Esto **reemplaza** el primer punto de la lista de "tests de resume válidos" de la revisión anterior: ya no hay resume ante falla de lock, sea por conflicto o por red.

Esta decisión prioriza no dejar órdenes huérfanas en `PENDING` por sobre permitir un retry transparente ante una falla transitoria de red en este paso puntual — una desviación explícita de la premisa general de la saga ("ante falla de red, retener estado para que el retry no duplique efectos"), acotada únicamente al paso de lock de stock.

**Sin cambios**: el resume ante falla en el paso de Pagos (`create_checkout_session`) sigue intacto — la orden permanece en `PENDING` y el retry la retoma, porque ahí sí Pagos es idempotente por `order_id` y no hay ambigüedad sobre si el lock se concretó.

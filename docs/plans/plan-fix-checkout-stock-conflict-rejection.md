---
estado: cerrado
plan: fix-checkout-stock-conflict-rejection
nombre: Rechazar orden cuando falla el lock de stock en checkout
fecha_inicio: 2026-06-19
fecha_cierre: 2026-06-19
commits: [532275b, 98c9316, 9fda458]
---

# Plan — Rechazar orden cuando falla el lock de stock en checkout

> Al implementar, copiar este archivo a `docs/plans/plan-fix-checkout-stock-conflict-rejection.md` (no es uno de los 6 planes numerados del roadmap, sigue el patrón de `plan-ttl-pending-orders.md`).

## Progreso

- [x] CP.1 — `Order.advance_to_rejected` recibe actor_type explícito
- [x] CP.2 — `CheckoutService.checkout` rechaza la orden si falla el lock de stock
- [x] CP.3 — Nota de revisión en ADR-003

## Contexto

Bug reportado: cuando Productos devuelve 409 (stock insuficiente) durante `POST /orders/checkout`, la orden ya fue creada en `PENDING` (por diseño de idempotencia, ADR-003) y la excepción se lanza **sin ningún manejo** alrededor de la llamada a `lock_stock_for_order` (`app/services/checkout_service.py:49`). La orden queda en `PENDING` para siempre: nunca se marca `REJECTED`, no hay historial de por qué falló, y el buyer no puede volver a intentar comprar ese carrito porque el índice único `uniq_buyer_active_order` (status=PENDING) bloquea crear una orden nueva — el `get_active_pending_order_for_buyer` siempre la va a encontrar y reintentar el mismo lock fallido en loop.

Al discutir el alcance, se confirmó que el mismo problema aplica a **cualquier falla del lock**, no solo al conflicto de stock real (409): si Productos está caído o responde con timeout (`ServiceUnavailableError`), también se decidió rechazar la orden de inmediato en vez de mantenerla en `PENDING` para un retry transparente. Esto es una decisión consciente que revierte parcialmente la premisa de ADR-003 ("ante falla de red, la saga retiene estado para que el retry no duplique efectos") **solo para el paso de lock de stock** — el paso de Pagos no se toca, ahí el resume ante falla de red sigue intacto.

## Objetivo

Que ninguna falla de `lock_stock_for_order` (409 o error de red/disponibilidad) deje una orden huérfana en `PENDING`. La orden pasa a `REJECTED` con el actor correcto en el historial, y el buyer puede iniciar un checkout nuevo (se crea una orden distinta) sin quedar bloqueado por el índice único de orden activa.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `OrderService.reject_order` (transición a REJECTED + persistencia) | ya existe, se reusa | `app/services/order_service.py:153` |
| `Order.advance_to_rejected()` | existe pero hardcodea `OrderActorType.PAYMENT_SERVICE`, hay que parametrizar | `app/repositories/models/order.py:142` |
| `OrderActorType` enum | existe, falta agregar `PRODUCTS_SERVICE` | `app/services/models/order_actor_type.py` |
| Patrón de uso (callback de Pagos REJECTED) | ya rechaza + libera stock, referencia de estilo | `app/services/checkout_service.py:73-75` |
| Liberar stock al rechazar por fallo de lock | **no aplica** — si el lock falló (409 o error), nada quedó lockeado en Productos; no hay nada que liberar (distinto del caso de pago rechazado, que libera porque el lock sí se había concretado) | — |
| Status code HTTP devuelto al cliente | no cambia: 409→409, 500/timeout→502 (vía `ServiceUnavailableError`); el middleware ya mapea ambas excepciones, solo agregamos el side-effect de rechazo antes de re-lanzar | `app/api/middlewares/exception_handlers.py:102-132` |
| Tests de router existentes (`test_post_checkout_returns_409_when_stock_insufficient`, `test_post_checkout_returns_502_when_products_returns_500`) | no requieren cambios — solo verifican status code/body, no acceden al repo (capa router no testea estado de DB) | `tests/api/routers/test_checkout_router.py:73,113` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| Actor del historial al rechazar por falla de stock | `Order.advance_to_rejected(actor_type: OrderActorType)` pasa a recibir el actor como parámetro (en vez de hardcodear `PAYMENT_SERVICE`). Se agrega `OrderActorType.PRODUCTS_SERVICE`. El callback de Pagos sigue pasando `PAYMENT_SERVICE` explícitamente. |
| Alcance del rechazo automático | Cualquier excepción de `lock_stock_for_order` — `ConflictError` (409, stock insuficiente real) **o** `ServiceUnavailableError` (red/timeout/5xx de Productos) — rechaza la orden de inmediato. Decisión explícita que prioriza no dejar órdenes huérfanas en `PENDING` por sobre permitir retry transparente ante una falla transitoria de red en este paso puntual. |
| Resume ante falla en el paso de Pagos | **Sin cambios.** Si falla `create_checkout_session` (después de que el lock ya tuvo éxito), la orden sigue en `PENDING` y el retry la retoma — eso es responsabilidad de un caso distinto, no tocado por este fix. |
| Liberación de stock al rechazar por fallo de lock | No aplica — el lock nunca se concretó, no hay nada que liberar en Productos. |
| ADR-003 | Se agrega una sección de revisión fechada, documentando que el resume ante falla de red queda excluido específicamente para el paso de lock de stock (no para el paso de Pagos). |

## Checkpoints

---

### CP.1 — `Order.advance_to_rejected` recibe actor_type explícito

**Estado:** completed

**Idea / Por qué**

Hoy `advance_to_rejected()` hardcodea `OrderActorType.PAYMENT_SERVICE`, pero a partir de este fix también se llama desde un rechazo originado por Productos. Sin este cambio, el historial de auditoría diría "Payment service" para un rechazo que en realidad originó un fallo de stock — dato incorrecto y permanente en la tabla append-only `OrderStatusHistory`.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Model_ (`tests/repositories/models/test_order_transitions.py`)
- `test_advance_to_rejected_from_pending` — actualizar la llamada existente para pasar `actor_type=OrderActorType.PAYMENT_SERVICE` (mantiene el caso ya cubierto).
- `test_advance_to_rejected_uses_given_actor_type` — nuevo, llama `order.advance_to_rejected(OrderActorType.PRODUCTS_SERVICE)` y verifica `record.actor_type() == OrderActorType.PRODUCTS_SERVICE` (mismo patrón que `test_advance_to_confirmed_uses_payment_service_actor` y `test_advance_to_cancelled_from_pending_appends_history_with_ttl_job_actor`).
- `test_advance_to_rejected_raises_conflict_when_not_pending` — actualizar la llamada para pasar un `actor_type` cualquiera (ej. `OrderActorType.PAYMENT_SERVICE`); el comportamiento de la guarda no cambia.

**Implementación**

- `app/services/models/order_actor_type.py` — agregar `PRODUCTS_SERVICE = "products_service"`.
- `app/repositories/models/order.py:142-147` — cambiar la firma a `advance_to_rejected(self, actor_type: OrderActorType) -> None` y usar `actor_type` en `self._append_history(OrderStatus.REJECTED, actor_type)` en vez del valor hardcodeado.

**Mensaje del commit (propuesta)**

```
fix(orders): parametrize actor type on order rejection
```

---

### CP.2 — `CheckoutService.checkout` rechaza la orden si falla el lock de stock

**Estado:** completed

**Idea / Por qué**

Cierra el bug: envuelve la llamada a `lock_stock_for_order` en un `try/except` que captura `ConflictError` y `ServiceUnavailableError`, marca la orden `REJECTED` con actor `PRODUCTS_SERVICE`, y re-lanza la excepción original (el cliente sigue viendo el mismo status code que hoy). Como consecuencia, `OrderService.reject_order` necesita aceptar el actor como parámetro y pasarlo al modelo.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service_ (`tests/services/test_order_service.py`)
- Actualizar el helper `_order()` (línea 54) para pasar `actor_type=OrderActorType.PAYMENT_SERVICE` en la llamada a `reject_order` (import nuevo de `OrderActorType`). No es un test nuevo, es ajuste de firma para que siga compilando.

_Capa Service_ (`tests/services/test_checkout_service.py`)
- `test_checkout_raises_conflict_when_stock_insufficient` — ampliar el test existente: además de `pytest.raises(ConflictError, ...)`, verificar que la orden creada quedó `REJECTED` y que el último registro de historial tiene `actor_type() == OrderActorType.PRODUCTS_SERVICE`. Usar `self._order_repo.list_by_buyer(self._buyer_id(), OrderStatus.REJECTED, limit=10, offset=0)` para ubicarla (agregar helper `_rejected_order_for_buyer()` si conviene, siguiendo la convención de no repetir literales).
- `test_checkout_creates_new_order_when_retried_after_stock_conflict` — nuevo. Primer intento con `configure_lock(status_code=409)` → `ConflictError`, la orden queda `REJECTED`. Segundo intento con lock y payments exitosos → se crea una orden **nueva** (`order_id` distinto del rechazado), queda en `PENDING`, y la rechazada sigue `REJECTED` (no se reescribe).
- Reemplazar `test_checkout_resumes_when_lock_failed_on_first_attempt` por `test_checkout_rejects_order_and_creates_new_one_when_lock_fails_with_service_unavailable` — mismo escenario base (lock devuelve 500 en el primer intento) pero la aserción cambia: ya no es "resume la misma orden", ahora es "la primera queda `REJECTED`, el segundo intento crea una orden nueva que sí completa el checkout". Este es el caso que el usuario pidió "dejar asentado" explícitamente.
- `test_checkout_resumes_when_payments_failed_after_lock_on_first_attempt` — **sin cambios**, fuera de alcance (la falla es en Pagos, no en el lock).
- `test_checkout_raises_service_unavailable_when_cart_fails` y `test_checkout_raises_service_unavailable_when_payments_fails` — sin cambios (la primera falla antes de crear la orden; la segunda es el caso de Pagos, no tocado).

**Implementación**

- `app/services/order_service.py:153-156` — `reject_order(self, order_id: int, actor_type: OrderActorType) -> None`, pasa `actor_type` a `order.advance_to_rejected(actor_type)`. Import de `OrderActorType`.
- `app/services/checkout_service.py`:
  - Import `ConflictError`, `ServiceUnavailableError`, `OrderActorType`.
  - Envolver la línea 49 (`self._products_client.lock_stock_for_order(...)`) en:
    ```python
    try:
        self._products_client.lock_stock_for_order(order.id(), lock_items)
    except (ConflictError, ServiceUnavailableError):
        self._order_service.reject_order(order.id(), actor_type=OrderActorType.PRODUCTS_SERVICE)
        raise
    ```
  - Línea 74 (`self._order_service.reject_order(order_id)` en `handle_payment_callback`) — actualizar a `reject_order(order_id, actor_type=OrderActorType.PAYMENT_SERVICE)`.

**Mensaje del commit (propuesta)**

```
fix(orders): reject order when stock lock fails during checkout

- wrap lock_stock_for_order in try/except for ConflictError and ServiceUnavailableError
- reject the order with PRODUCTS_SERVICE actor instead of leaving it stuck in PENDING
- a retried checkout now creates a fresh order instead of looping on the same failed lock
```

---

### CP.3 — Nota de revisión en ADR-003

**Estado:** completed

**Idea / Por qué**

ADR-003 documenta explícitamente "Primer intento falla en lock → orden queda en PENDING → segundo intento retoma" como comportamiento esperado. Ese texto deja de ser cierto con este fix. Por convención del repo (`CLAUDE.md` — Phase 5), las revisiones de decisiones se asientan con una sección fechada en el propio ADR, sin reescribir la decisión original.

**Implementación**

- `docs/adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md` — agregar al final una sección `## Revisión — 2026-06-19: rechazo inmediato ante fallo de lock de stock` explicando: el bug encontrado (orden huérfana en PENDING), que ahora cualquier falla de `lock_stock_for_order` (409 o `ServiceUnavailableError`) rechaza la orden, que esto reemplaza el párrafo "Primer intento falla en lock → orden queda en PENDING...", y que el resume ante falla de Pagos **no** cambia.
- Actualizar el `Status` del frontmatter del ADR para reflejar la nueva fecha de revisión (mismo patrón que la revisión de 2026-05-31).

**Mensaje del commit (propuesta)**

```
docs(orders): note lock-failure revision in adr-003
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- Los 3 CPs marcados `[x]`.
- `docs/adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md` actualizado.
- Plan copiado a `docs/plans/plan-fix-checkout-stock-conflict-rejection.md` con frontmatter `estado: cerrado` al cerrar.

## Fuera de alcance del plan

- Cambios en routers o en tests de router — el status code HTTP no cambia, y la capa router no testea estado de DB.
- Liberación de stock al rechazar por fallo de lock — no aplica, nada quedó lockeado.
- Cualquier cambio al manejo de fallas en el paso de Pagos (`create_checkout_session`) — el resume ante falla de red ahí sigue intacto.
- Agregar un actor type específico para fallas de red vs. conflicto real (`ServiceUnavailableError` vs `ConflictError`) — ambas usan `PRODUCTS_SERVICE`, no se distingue la causa en el historial.

## Verificación

- Correr `make test-only ARGS="tests/repositories/models/test_order_transitions.py tests/services/test_order_service.py tests/services/test_checkout_service.py"` después de cada CP (lo corre el usuario, según convención del repo).
- `make check` al final.
- Manual: con `make run-dev`, simular un 409 de Productos (o levantar el stub) en `POST /orders/checkout`, confirmar que la orden queda `REJECTED` (`GET /orders/me`) y que un segundo `POST /orders/checkout` crea una orden nueva en vez de fallar por índice único.

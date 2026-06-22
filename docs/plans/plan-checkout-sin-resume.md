---
estado: cerrado
plan: checkout-sin-resume
nombre: Checkout sin resume — una orden por intento, sin cancelar manual, fin del TTL propio
fecha_inicio: 2026-06-21
fecha_cierre: 2026-06-21
commits: [db6ab21, ece43a9, f7507f1, d365921, d8b7e1e, eb9a536, ef1a0a9]
---

# Plan — Checkout sin resume: una orden por intento, sin cancelar manual, fin del TTL propio

> Al implementar, copiar a `docs/plans/plan-checkout-sin-resume.md`.

## Progreso

- [x] CP.1 — Sacar el índice único "una orden activa por buyer" (modelo + migración)
- [x] CP.2 — `CheckoutService.checkout` siempre crea una orden nueva (+ tope + rollback en pagos)
- [x] CP.3 — `CheckoutService.request_payment_link_for_order` (retomar pago de una orden existente)
- [x] CP.4 — Remover infraestructura de TTL y de cancelación manual (quedan sin caller)
- [x] CP.5 — Endpoint `POST /orders/{id}/checkout`
- [x] CP.6 — Documentación (ADR-005 nuevo, ADR-003/004 superseded, architecture design)

## Contexto

Arrancamos discutiendo un botón de "cancelar orden pendiente" para el buyer. Al analizar el race que eso introducía (pago tardío de Stripe sobre una orden ya cancelada por el buyer), **se decidió eliminar la cancelación manual del buyer por completo** — la única forma en que una orden deja `PENDING` es vía el callback de Pagos (`CONFIRMED` / `REJECTED`, este último reusado también para sesiones de Stripe vencidas) o por un rollback inmediato si falla algo del lado nuestro durante el checkout (lock de stock o creación de sesión de pago). Esto elimina el race de raíz, no lo mitiga: no hay ningún camino para que una orden quede `CANCELLED` mientras su sesión de Stripe sigue viva, porque no hay cancelación manual.

En paralelo, se decidió simplificar el modelo de fondo:

- El FRONT ya garantiza que no se puede mandar `checkout` dos veces para el mismo intento (el botón redirige a Pagos; volver atrás lleva al detalle de la orden). Eso es lo que hoy resolvíamos con "buscar la orden activa y reusarla" — pasa a resolverse por flujo de navegación del FRONT, no por lookup en el backend. Por lo tanto, **`POST /orders/checkout` siempre crea una orden nueva**, sin excepción.
- Stripe maneja el vencimiento de sus propias sesiones. Pagos nos avisa ese vencimiento reusando el callback existente (`result: "REJECTED"`) — nuestro TTL propio (`OrderExpiryService`, ADR-004) deja de tener motivo de existir.
- Si el lock de stock **o** la creación de la sesión de pago fallan, la orden se rechaza (`REJECTED`) y se hace rollback de inmediato — ya lo hacíamos para el lock (fix de esta mañana), se extiende a Pagos. Con esto, `PENDING` significa una sola cosa sin ambigüedad: "lock concretado + sesión de pago creada con éxito, esperando al comprador".
- Sin cancelación manual ni resume, **ya no hace falta el límite de "una sola orden activa por buyer"** — se permite tener varias `PENDING` simultáneas. Para pagar una específica existe un endpoint nuevo que solo llama a Pagos (el stock ya está lockeado). Para no permitir que esto reserve stock sin límite, se agrega un tope configurable de órdenes `PENDING` simultáneas por buyer.

**Tradeoff consciente, sin solución en este plan**: sin cancelar manual, si un buyer llega al tope de pendientes, no tiene salida propia — tiene que esperar a que Stripe expire alguna sesión vieja (lo maneja Pagos, típicamente hasta 24hs) para poder iniciar un checkout nuevo. Se acepta a cambio de eliminar el race de raíz.

## Objetivo

- `POST /orders/checkout` siempre crea una orden nueva (nunca retoma una vieja, nunca se cancela manualmente).
- `POST /orders/{order_id}/checkout` permite re-pedir el link de pago de una orden `PENDING` existente, sin tocar stock.
- Cualquier falla del lock de stock **o** de la creación de sesión de pago rechaza la orden (`REJECTED`) y hace rollback — `PENDING` solo existe mientras hay una sesión de pago viva.
- Se elimina el TTL job propio (`OrderExpiryService` + lifespan + config asociada) y todo lo que dependía de "una sola orden activa".
- Se agrega un tope configurable de órdenes `PENDING` simultáneas por buyer.

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| Cancelación manual del buyer | **Eliminada por completo.** No hay endpoint de cancelar. La única forma de salir de `PENDING` es vía Pagos (`CONFIRMED`/`REJECTED`) o rollback automático ante falla de lock/pago. Esto elimina de raíz el race de "pago tardío sobre orden cancelada" — no hay ningún camino hacia `CANCELLED` desde este flujo. |
| `Order.advance_to_cancelled()` | Se **elimina** (no se parametriza) — sin TTL ni cancelar manual, queda sin ningún caller. `OrderStatus.CANCELLED` se queda en el enum, reservado para la futura Historia 35 (fuera de alcance). |
| Guard de `handle_payment_callback` | **Sin cambios.** El guard actual (`if status in (CONFIRMED, REJECTED): return`) ya es correcto: como nunca se llega a `CANCELLED` desde `PENDING` en este flujo, no hay caso nuevo que cubrir. |
| Resume silencioso de `checkout()` | Se elimina. Cada `POST /orders/checkout` crea una orden nueva sin excepción. |
| "Una orden activa por buyer" (índice único) | Se elimina del modelo **y** se genera una migración nueva para aplicarlo a bases reales (el modelo solo determina el esquema de bases de test creadas con `metadata.create_all`; sin migración, las bases reales con el índice de la migración `0001` quedan con drift). |
| TTL propio (ADR-004) | Se elimina por completo (no se deja deprecado). Confiamos en que Pagos notifique el vencimiento de la sesión de Stripe reusando `result: "REJECTED"` del callback existente (contrato ya documentado, sin cambios de payload). |
| Falla de `create_checkout_session` durante el checkout | Rechaza la orden (`REJECTED`, actor `PAYMENT_SERVICE`) + libera stock de inmediato, mismo patrón que ya existe para el lock de Productos. |
| Tope de órdenes `PENDING` por buyer | Nuevo: `MAX_PENDING_ORDERS_PER_BUYER`, default propuesto `5`, inyectado a `CheckoutService` por constructor (sigue el patrón de `app/api/dependencies/checkout_service.py`, ningún service accede a `environment_configuration` directamente). |
| Pagar una orden específica | Nuevo método `request_payment_link_for_order(buyer, order_id)` — valida pertenencia + `PENDING`, llama solo a Pagos (no a Productos), mismo rollback-on-failure. |

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Índice único `uniq_buyer_active_order` | Definido en el modelo (`Order.__table_args__`) **y** en la migración `0001_create_orders_tables.py` — hay que sacarlo de los dos lugares | `app/repositories/models/order.py:52-59` |
| `OrderExpiryService` + wiring en lifespan | Implementación completa y activa (ADR-004 dice "postergada", quedó desactualizado) | `app/services/order_expiry_service.py`, `app/api/config/api_lifespan.py:23-49,72,83-86` |
| `Order.advance_to_cancelled` | Único caller es `OrderService.cancel_expired_order`, que se elimina en este mismo plan — queda sin uso, se borra | `app/repositories/models/order.py:149-154`, `app/services/order_service.py:144-147` |
| `get_active_pending_order_for_buyer` | Único caller es `CheckoutService.checkout()` — se elimina junto con el branch de resume | `app/services/order_service.py:47-48`, `app/repositories/order_repository.py:53-62` |
| Patrón rollback-on-failure ya construido hoy | `CheckoutService.checkout()` ya hace `try/except (ConflictError, ServiceUnavailableError): reject_order(...); raise` para el lock — se replica para `create_checkout_session` | `app/services/checkout_service.py:48-56` |
| `reject_order(order_id, actor_type)` | Ya parametrizado (fix de hoy), se reusa con `actor_type=PAYMENT_SERVICE` para la falla de pagos | `app/services/order_service.py:153-157` |
| Guard de `handle_payment_callback` | Ya cubre `CONFIRMED`/`REJECTED`; no necesita tocarse porque `CANCELLED` deja de ser alcanzable desde `PENDING` | `app/services/checkout_service.py:70` |
| Contrato de callback de Pagos | Ya documenta `result: "CONFIRMED" \| "REJECTED"` y ya advierte "sin esta notificación, la orden queda indefinidamente PENDING" — confirma que depender de Pagos para el vencimiento no es un riesgo nuevo | `docs/contract-payments-callback.md` |
| ADR-004 (TTL) | Pasa a `Superseded by ADR-005` | `docs/adr/ADR-004-ttl-pending-asyncio-lifespan.md` |
| ADR-003 (saga/resume) | El mecanismo de resume queda superseded por ADR-005; el resto (idempotencia de Productos/Pagos por `order_id`, multi-vendor) sigue vigente | `docs/adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md` |

## Checkpoints

---

### CP.1 — Sacar el índice único "una orden activa por buyer"

**Estado:** completed

**Idea / Por qué**

Habilita que existan varias órdenes `PENDING` simultáneas por buyer. Sin este cambio, el CP.2 (checkout siempre crea nueva orden) rompe con `IntegrityError` en cuanto haya una segunda orden `PENDING` para el mismo buyer.

**Por qué hacen falta dos cambios (modelo + migración) y no uno solo**: el `Index` en `Order.__table_args__` es lo que SQLAlchemy usa para crear el esquema en bases de test (`Base.metadata.create_all`, sin pasar por Alembic) — sacarlo de ahí alcanza para que los tests nuevos del CP.2 no rompan. Pero las bases reales (dev/staging/prod) ya tienen el índice físicamente creado por la migración `0001`; sin una migración nueva que lo borre, esas bases quedan con un índice que el modelo ya no declara — drift entre esquema real y modelo, y el constraint seguiría bloqueando inserts de verdad.

**Tests**

Sin tests propios — un índice no se testea de forma aislada. Queda verificado indirectamente por los tests del CP.2.

**Implementación**

- `app/repositories/models/order.py:52-59` — eliminar el bloque `__table_args__`.
- Migración nueva: `make db-migration m="drop unique active order index"`, completar `upgrade()` con `op.drop_index("uniq_buyer_active_order", table_name="orders")` y `downgrade()` recreándolo igual que en `0001_create_orders_tables.py:32-38`.

**Mensaje del commit (propuesta)**

```
feat(orders): allow multiple pending orders per buyer
```

---

### CP.2 — `CheckoutService.checkout` siempre crea una orden nueva

**Estado:** completed

**Idea / Por qué**

Núcleo del rediseño: sacar el branch de "buscar orden activa y reusarla", agregar el tope de pendientes, y extender el rollback-on-failure (ya existente para el lock) a la creación de la sesión de pago.

**Tests a escribir (TDD)**

_Capa Service_ (`tests/services/test_checkout_service.py` — reescritura sustancial)
- `test_checkout_always_creates_a_new_order` — dos llamadas a `checkout()` con el mismo buyer y mismo carrito (ambas exitosas) devuelven `order_id` distintos, ambas `PENDING`.
- `test_checkout_raises_conflict_when_buyer_reaches_max_pending_orders` — instanciar el service con `max_pending_orders_per_buyer=2` en el setup del test (no usar el default de 5 para no crear 5 órdenes por test); la llamada que excede el tope lanza `ConflictError`.
- `test_checkout_rejects_order_and_releases_stock_when_payments_fails` — `payments_api.configure(status_code=500)` + `mock_stock_release`; verifica `ServiceUnavailableError` y que la orden quedó `REJECTED` con actor `PAYMENT_SERVICE` en el historial.
- Eliminar los tests de "resume" que ya no aplican: `test_checkout_resumes_when_payments_failed_after_lock_on_first_attempt`, `test_checkout_resumes_from_pending_and_returns_existing_payment_link_idempotently`.
- Mantener sin cambios de fondo: `test_checkout_creates_new_order_for_buyer`, `test_checkout_snapshots_cart_items_on_order`, `test_checkout_calculates_total_amount_from_cart`, `test_checkout_returns_order_id_and_payment_link`, `test_checkout_raises_conflict_when_stock_insufficient`, `test_checkout_creates_new_order_when_retried_after_stock_conflict`, `test_checkout_rejects_order_and_creates_new_one_when_lock_fails_with_service_unavailable`.

**Implementación**

- `app/services/checkout_service.py` — `checkout()`: eliminar la búsqueda de `get_active_pending_order_for_buyer`; antes de crear la orden:
  ```python
  if self._order_service.count_pending_orders_for_buyer(buyer.profile_id()) >= self._max_pending_orders_per_buyer:
      raise ConflictError("Buyer has reached the maximum number of pending orders")
  order = self._create_new_order_for(buyer, shipping_address)
  ```
  Envolver `create_checkout_session` igual que el lock:
  ```python
  try:
      payment_link = self._payments_client.create_checkout_session(...)
  except ServiceUnavailableError:
      self._products_client.release_stock_for_order(order.id())
      self._order_service.reject_order(order.id(), actor_type=OrderActorType.PAYMENT_SERVICE)
      raise
  ```
  Nuevo parámetro de constructor `max_pending_orders_per_buyer: int`.
- `app/services/order_service.py` — eliminar `get_active_pending_order_for_buyer`; agregar `count_pending_orders_for_buyer(self, buyer_id: str) -> int`.
- `app/repositories/order_repository.py` — eliminar `get_active_by_buyer`; agregar `count_active_by_buyer(self, buyer_id: str) -> int`.
- `app/api/config/environment_configuration.py` — agregar `max_pending_orders_per_buyer: int = Field(alias="MAX_PENDING_ORDERS_PER_BUYER", default=5)`.
- `app/api/dependencies/checkout_service.py` — pasar `max_pending_orders_per_buyer=environment_configuration.max_pending_orders_per_buyer`.

**Mensaje del commit (propuesta)**

```
feat(orders): create a new order on every checkout call

- drop the active-order lookup and resume branch
- cap concurrent pending orders per buyer (MAX_PENDING_ORDERS_PER_BUYER)
- roll back stock and reject the order if create_checkout_session fails
```

---

### CP.3 — `CheckoutService.request_payment_link_for_order`

**Estado:** completed

**Idea / Por qué**

Cubre "pagar una orden `PENDING` específica" sin tocar stock — el botón del detalle de la orden.

**Revisión durante la ejecución**: a diferencia de `checkout()`, este método **no hace rollback** si falla `create_checkout_session`. La orden ya tiene una sesión de pago válida creada en el checkout original (si esa primera llamada hubiera fallado, la orden ya estaría `REJECTED`, no `PENDING`). Una falla al *repedir* el link no implica que la sesión original esté muerta — cancelar acá arriesga destruir una orden con una sesión todavía pagable por un hiccup transitorio de red. Se propaga el error (502) y la orden queda `PENDING` sin tocar.

**Tests a escribir (TDD)**

_Capa Service_ (`tests/services/test_checkout_service.py`, nueva sección)
- `test_request_payment_link_for_order_returns_payment_link` — orden `PENDING` ya creada; verifica que devuelve el link sin llamar a Productos (sin `mock_stock_release` ni mock de lock registrados — si el código llamara a Productos, pytest_httpx fallaría).
- `test_request_payment_link_for_order_raises_permissions_error_when_order_belongs_to_another_buyer`.
- `test_request_payment_link_for_order_raises_conflict_when_order_not_pending`.
- `test_request_payment_link_for_order_leaves_order_pending_when_payments_fails` — sin mock de release registrado: si el código llamara a Productos, pytest_httpx fallaría.

**Implementación**

- `app/services/checkout_service.py` — nuevo método:
  ```python
  def request_payment_link_for_order(self, buyer: User, order_id: int, success_url: str, cancel_url: str) -> str:
      order = self._order_service.get_my_order(order_id, buyer.profile_id())
      if order.status() != OrderStatus.PENDING:
          raise ConflictError(f"Cannot request payment for order {order_id} from status {order.status().value}")
      return self._payments_client.create_checkout_session(
          order_id=order.id(), amount=float(order.total_amount()),
          success_url=success_url, cancel_url=cancel_url, user=buyer,
      )
  ```

**Mensaje del commit (propuesta)**

```
feat(orders): add request_payment_link_for_order to retry payment only
```

---

### CP.4 — Remover infraestructura de TTL y de cancelación manual

**Estado:** completed

**Idea / Por qué**

Todo lo que dependía de "una sola orden activa" o de cancelación queda sin caller: el TTL job (ya no hace falta, Pagos avisa el vencimiento) y `advance_to_cancelled` (sin TTL ni cancelar manual, no lo llama nadie). Se borra completo, no se deja deprecado.

**Tests**

- Eliminar `tests/services/test_order_expiry_service.py` completo.
- `tests/repositories/models/test_order_transitions.py` — eliminar la sección "ADVANCE TO CANCELLED" completa (los 3 tests existentes).
- Búsqueda exhaustiva antes de borrar: confirmar que ningún otro test depende de `OrderExpiryService`, `cancel_expired_order`, `list_expired_pending_orders`, `list_expired_pending_for_ttl`, `advance_to_cancelled`.

**Implementación**

- Eliminar `app/services/order_expiry_service.py`.
- `app/api/config/api_lifespan.py` — eliminar `_purge_loop`, `_ORDER_TTL_ADVISORY_LOCK_ID`, la creación/cancelación de `ttl_task`, y la instanciación de `ProductsClient`/`_id_token_provider` si quedan sin otro uso en el archivo.
- `app/api/config/environment_configuration.py` — eliminar `ttl_pending_seconds`, `purge_interval_seconds`.
- `app/services/order_service.py` — eliminar `cancel_expired_order`, `list_expired_pending_orders`.
- `app/repositories/order_repository.py` — eliminar `list_expired_pending_for_ttl`.
- `app/repositories/models/order.py` — eliminar `advance_to_cancelled` (líneas 149-154).
- Buscar y limpiar referencias a `TTL_PENDING_SECONDS` / `PURGE_INTERVAL_SECONDS` en `.env.example`, `docker-compose*.yml`, `README.md` si existen.

**Mensaje del commit (propuesta)**

```
chore(orders): remove the in-process TTL purge job and manual cancellation

- Payments now notifies session expiry via the existing REJECTED callback
- drop OrderExpiryService, the lifespan purge loop, TTL config, and the
  now-unused advance_to_cancelled transition
```

---

### CP.5 — Endpoint `POST /orders/{id}/checkout`

**Estado:** completed

**Idea / Por qué**

Expone `request_payment_link_for_order` (CP.3) al buyer.

**Tests a escribir (TDD)**

_Capa Router_ (`tests/api/routers/test_order_router.py`, nueva sección)
- 200 + payment link, sobre una orden `PENDING` propia.
- 409 si la orden no está `PENDING`.
- 403 si la orden es de otro buyer.
- 404 si la orden no existe.
- 502 si Pagos falla — y verificar (vía un `GET /orders/{id}` posterior) que la orden sigue `PENDING` (CP.3: sin rollback en el retry).
- Agregar helper `_pending_order_id(self, buyer_id: str = "buyer_001") -> int` (checkout sin callback posterior).

**Implementación**

- `app/api/schemas/checkout_schemas.py` — nuevo `RequestPaymentLinkRequestSchema` (`success_url`, `cancel_url`, sin `shipping_address`). Reusar `CheckoutResponseSchema` para la respuesta.
- `app/api/routers/order_router.py`:
  ```python
  @router.post(
      "/{order_id}/checkout",
      status_code=http_status.HTTP_200_OK,
      summary="Reintenta el pago de una orden pendiente (comprador)",
  )
  def request_payment_for_order(
      checkout_service: CheckoutServiceDependency,
      user: UserDependency,
      order_id: int,
      body: RequestPaymentLinkRequestSchema,
  ) -> CheckoutResponseSchema:
      payment_link = checkout_service.request_payment_link_for_order(
          user, order_id, body.success_url, body.cancel_url
      )
      return CheckoutResponseSchema(order_id=order_id, payment_link=payment_link)
  ```
- `make docs` al final del CP.

**Mensaje del commit (propuesta)**

```
feat(orders): expose POST /orders/{id}/checkout to retry payment
```

---

### CP.6 — Documentación

**Estado:** completed

**Implementación**

- **ADR-005 nuevo** (`docs/adr/ADR-005-checkout-sin-resume.md`): contexto (resumen de esta discusión, incluyendo por qué se descartó la cancelación manual del buyer), decisión (los 4 cambios: sin resume, sin cancelar manual, rollback simétrico lock+pagos, sin TTL propio, tope configurable), alternativas consideradas (mantener cancelar manual + mitigar el race con logging; permitir múltiples órdenes con Idempotency-Key), consecuencias (riesgos aceptados: dependencia de que el FRONT no duplique submits, dependencia de que Pagos notifique vencimiento, buyer sin salida propia al llegar al tope de pendientes). Marca `Supersedes: [[ADR-003]] (mecanismo de resume), [[ADR-004]] (TTL job)`.
- `docs/adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md` — nota de status: `Superseded parcialmente por [[ADR-005]]`.
- `docs/adr/ADR-004-ttl-pending-asyncio-lifespan.md` — `Status: Superseded by [[ADR-005]]`.
- `docs/orders_architecture_design.md:325-332` — actualizar tabla "8.1 Comprador" con el endpoint nuevo; revisar el diagrama de la saga si menciona resume/TTL.
- `make docs` (ya corrido en CP.5, confirmar que sigue actualizado).

**Mensaje del commit (propuesta)**

```
docs(orders): add ADR-005 and supersede the resume and TTL ADRs
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde.
- `make docs` corrido.
- Los 6 CPs marcados `[x]`.
- ADR-005 creado, ADR-003/004 con status actualizado.
- Plan copiado a `docs/plans/plan-checkout-sin-resume.md`, `estado: cerrado` al cerrar.

## Fuera de alcance del plan

- Cualquier forma de cancelación de orden — ni manual del buyer ni por TTL propio. Si en el futuro hace falta (ej. Historia 35), es una decisión nueva con su propio análisis de race conditions.
- Negociar con Pagos un endpoint de "invalidar sesión" o "consultar estado de sesión".
- Historia 35 (cancelar `CONFIRMED`/`PREPARING`).
- Idempotency-Key del FRONT — no hace falta con este diseño.

## Verificación

- `make test-only ARGS="tests/repositories/models/test_order_transitions.py tests/services/test_checkout_service.py tests/api/routers/test_order_router.py"` después de cada CP de service/router.
- `make check` y `make docs` al final.
- Manual: con `make run-dev`, hacer 2 `POST /orders/checkout` seguidos del mismo buyer → confirmar 2 órdenes `PENDING` distintas; pedir el link de una de ellas con `POST /orders/{id}/checkout`; forzar fallo de Pagos y confirmar que la orden queda `REJECTED` con stock liberado; superar el tope de pendientes y confirmar 409.

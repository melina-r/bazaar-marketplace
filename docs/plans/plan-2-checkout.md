---
estado: cerrado
plan: 2
nombre: Checkout
fecha_inicio: 2026-05-31
fecha_cierre: 2026-06-01
commits: [ver tabla Resumen de commits]
---

# Plan 2 — Checkout (Historia 11)

## Progreso

- [x] CP-2.1 — Saga states + Order model transitions + migration
- [x] CP-2.2 — Contracts + Clients HTTP (Cart, Products, Payments) + fixtures + tests
- [x] CP-2.3 — CheckoutService + OrderRepository.get_active_by_buyer + service tests
- [x] CP-2.4 — POST /orders/checkout — schemas + router + tests
- [x] CP-2.5 — Payment callback (handle_payment_callback + POST /internal/...) + TODO Plan 2 replacements
- [x] CP-2.6 — Revisión cruzada historia 11
- [x] CP-2.7 — Alineamiento de convenciones en archivos tocados por el plan
- [x] CP-2.8 — Reflexión HTTP mocking + cierre

## Contexto

Plan 1 dejó modelos, repositorios y endpoints de lectura/avance manual. Plan 2 implementa el flujo completo de checkout con la saga de estado persistido (ADR-003), integra Cart, Products y Payments, y cierra la historia 11 (8 pts).

**Principio de integración con servicios externos (aplica a todo el proyecto a partir de aquí):** los tests que ejercitan código que llama a un servicio externo via HTTP siempre mockean esa llamada con `pytest_httpx`. No se usan doubles en Python (MagicMock del client) ni se levantan servidores externos. Esto aplica a tests de client, de service y de router.

## Objetivo

Implementar `POST /orders/checkout` (saga INITIATED → PENDING) y `POST /internal/orders/{id}/payment-callback` (callback de Pagos con CONFIRMED/REJECTED), cerrando todos los CA de la historia 11.

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| 11 | Checkout e inicio de pago | CA 1–7 (todos) |

## Hallazgos previos a planear

| Entregable | Estado | Archivo |
|---|---|---|
| `OrderStatus` + saga states | ✅ hecho en CP-2.1 | `app/services/models/order_status.py` |
| `Order` transitions | ✅ hecho en CP-2.1 | `app/repositories/models/order.py` |
| Migración 0001 | ✅ hecho en CP-2.1 | `alembic/versions/0001_create_orders_tables.py` |
| `OrderRepository` | ya existe — falta `get_active_by_buyer` | `app/repositories/order_repository.py` |
| `FulfillmentRepository.save` | ya existe | `app/repositories/fulfillment_repository.py` |
| Clients HTTP para Órdenes | no existe | crear en `app/clients/` |
| `CheckoutService` | no existe | crear |
| `POST /orders/checkout` router | no existe | crear |
| `POST /internal/orders/{id}/payment-callback` | no existe | crear |
| Tests con `# TODO Plan 2` (7 markers, 4 archivos) | existe como deuda | `tests/services/`, `tests/api/routers/` |

## Decisiones de implementación

| Decisión | Resolución |
|---|---|
| Resume de saga interrumpida | Implementar resume completo (ADR-003 Accepted, cubre CA 5) |
| Callback service | Extender `CheckoutService` con `handle_payment_callback` |
| Visibilidad estados internos en GET /orders/me | Filtrar: estados internos no se exponen al FRONT |
| Contratos externos | Stubs según architecture design sección 7; investigar contratos reales antes de CP-2.2 |
| Shipping address | Solo validar no-vacío (CA 6) |
| Excepciones nuevas | **Mínimas**: `ConflictError` para stock insuficiente (409). **1 nueva**: `ServiceUnavailableError` (inglés, → 502). Política: nombres de excepciones en inglés. |
| Endpoint callback de Pagos | `POST /internal/orders/{order_id}/payment-callback` |
| CheckoutService | Nuevo servicio en `app/services/checkout_service.py`, separado de `OrderService` |
| Idempotencia de Productos | Asumida aguas abajo por ahora. Evaluar en sesión futura si la responsabilidad debe estar en Órdenes. |
| Idempotencia de Pagos | Confirmada: el servicio de Pagos es idempotente por `orderId`. En resume desde PENDING, se llama `create_checkout_session` de nuevo y devuelve el mismo link — no hace falta guardar el payment link en la orden. |
| Firma de checkout | `checkout(buyer, shipping_address, success_url, cancel_url)` — `success_url` y `cancel_url` los manda el frontend y los reenvía Órdenes. |

## Checkpoints

---

### CP-2.1 — Saga states + Order model transitions + migration

**Estado:** completed

Agrega los 4 estados internos de la saga a `OrderStatus`, los 6 métodos de transición al modelo `Order` (patrón idéntico al de `Fulfillment`), y la migración Alembic 0001 con las tablas y el partial unique index expandido a los 5 estados activos.

**Mensaje del commit**

```
feat(orders): add checkout saga states and Order transition methods
```

---

### CP-2.2 — Contracts + Clients HTTP (Cart, Products, Payments) + fixtures + tests

**Estado:** completed

**Paso 0 — Revisar contratos reales antes de codear**

Antes de escribir una línea de código, el usuario revisa qué endpoints ya están publicados por los otros equipos. Los que no estén definidos se asumen razonablemente según architecture design sección 7. Este paso es interactivo.

**Contratos a usar (actualizar con los reales una vez confirmados):**

| Operación | Método | Path | Body/Params | Response |
|---|---|---|---|---|
| Cart: get_cart | GET | `/carts/me` | headers del Gateway reenviados | `{data: [{productId, sellerId*, quantity, title, unitPrice, lineTotal, ...}], total}` — *sellerId pendiente (ver `contract-cart-seller-id.md`) |
| Cart: clear_cart | DELETE | `/carts/me` | headers del Gateway reenviados | **200** con body `{data: [], total: 0}` (no 204) |
| Products: lock_stock | POST | `/internal/products/stock-locks` | `{orderId: int, items: [{productId: int, quantity: int}]}` | 204 OK / 409 stock insuficiente. Idempotente por orderId. Ver `contract-products-stock-locks.md` |
| Products: release_stock | DELETE | `/internal/products/stock-locks/{orderId}` | — | 204 / 404 noop |
| Payments: create_session | POST | `/payments/checkout-session` | `{orderId: str, amount: float (monto total), description: str, successUrl: str, cancelUrl: str}` + headers `X-User-Profile-ID`, `X-User-Role` reenviados | 201 `{paymentUrl: str}` |

**Nuevas excepciones:**
- `app/exceptions/service_unavailable_error.py` — `ServiceUnavailableError(service: str)` → HTTP 502 (1 sola, en inglés)
- Stock insuficiente: `ConflictError` existente con detail descriptivo. No se crea clase nueva.

**Fixtures estandarizadas en `tests/conftest.py`**

Siguiendo el patrón de `mock_products_block` existente. Modelo simple por ahora; se mejora en CP-2.7 con el modelo que el usuario compartirá.

```python
@pytest.fixture
def mock_cart_get(httpx_mock: HTTPXMock) -> Callable[..., None]:
    def _mock(buyer_id: str, items: list[dict], status_code: int = 200) -> None:
        httpx_mock.add_response(
            url=f"{environment_configuration.cart_service_url}/carts/me",
            method="GET", status_code=status_code, json=items,
        )
    return _mock
```

Fixtures a crear:
- `mock_cart_get(buyer_id, items, status_code=200)`
- `mock_cart_clear(buyer_id, status_code=204)`
- `mock_stock_lock(order_id, status_code=200)` — también soporta `status_code=409`
- `mock_stock_release(order_id, status_code=204)` — también soporta `status_code=404`
- `mock_payments_create_session(order_id, payment_link, status_code=201)`

Variables de entorno a agregar en `app/api/config/environment_configuration.py`:
- `cart_service_url`
- `products_service_url` (puede ya existir — verificar)
- `payments_service_url`

**Tests a escribir — Capa Client**

Los tests de client usan `httpx_mock` directamente (verifican que el request HTTP generado es correcto).

`tests/clients/test_cart_client.py`:
- `test_get_cart_sends_request_to_correct_url_with_buyer_header`
- `test_get_cart_parses_response_items_correctly`
- `test_get_cart_raises_service_unavailable_on_500`
- `test_get_cart_raises_service_unavailable_on_connection_error`

`tests/clients/test_products_stock_client.py`:
- `test_lock_stock_sends_post_with_order_id_and_items`
- `test_lock_stock_raises_conflict_when_409_insufficient_stock`
- `test_lock_stock_raises_service_unavailable_on_500`
- `test_lock_stock_raises_service_unavailable_on_connection_error`
- `test_release_stock_sends_delete_with_order_id`
- `test_release_stock_is_noop_when_404`
- `test_release_stock_raises_service_unavailable_on_500`

`tests/clients/test_payments_client.py`:
- `test_create_session_sends_post_with_order_id_and_amount`
- `test_create_session_returns_payment_link`
- `test_create_session_returns_existing_link_when_already_created`
- `test_create_session_raises_service_unavailable_on_500`
- `test_create_session_raises_service_unavailable_on_connection_error`

**Implementación**
- Crear: `app/clients/cart_client.py` — `CartClient(base_url, timeout)` con `get_cart(buyer_id) -> list[CartItem]` y `clear_cart(buyer_id) -> None`
- Crear: `app/clients/products_stock_client.py` — `ProductsStockClient(base_url, timeout)` con `lock_stock(order_id, items) -> None` y `release_stock(order_id) -> None`
- Crear: `app/clients/payments_client.py` — `PaymentsClient(base_url, timeout)` con `create_session(order_id, amount, currency) -> str`
- Crear: `app/clients/models/cart_item.py` — `@dataclass CartItem(product_id, seller_id, title, quantity, unit_price)`
- Crear: `app/clients/models/stock_lock_item.py` — `@dataclass StockLockItem(product_id, quantity)`
- Crear: `app/exceptions/service_unavailable_error.py`
- Crear: `tests/clients/__init__.py` y archivos de test
- Modificar: `tests/conftest.py` — agregar fixtures `mock_cart_*`, `mock_stock_*`, `mock_payments_*`
- Modificar: `app/api/config/environment_configuration.py` — agregar service URLs

**Mensaje del commit**

```
feat(orders): add Cart, ProductsStock, and Payments HTTP clients with conftest fixtures
```

---

### CP-2.3 — CheckoutService + OrderRepository.get_active_by_buyer + service tests

**Estado:** completed

`CheckoutService` es un nuevo servicio en `app/services/checkout_service.py`, completamente separado del existente `OrderService`. `OrderService` lee órdenes del comprador; `CheckoutService` orquesta la saga de creación.

Saga con resume completo (per ADR-003): busca orden activa del buyer; si existe retoma desde su estado; si no existe la crea.

Verificar alineamiento de ADR-003 antes de implementar: la orden se persiste en `INITIATED` antes de cualquier side-effect. El ADR describe exactamente esto.

**Tests a escribir — Capa Service (`tests/services/test_checkout_service.py`)**
- `test_checkout_creates_new_order_when_no_active_order`
- `test_checkout_reads_cart_and_snapshots_items`
- `test_checkout_locks_stock_with_order_items`
- `test_checkout_creates_payment_session_with_total_amount`
- `test_checkout_returns_order_id_and_payment_link`
- `test_checkout_raises_conflict_when_stock_insufficient`
- `test_checkout_raises_service_unavailable_when_cart_fails`
- `test_checkout_raises_service_unavailable_when_payments_fails`
- `test_checkout_resumes_from_stock_lock_pending_re_calls_lock`
- `test_checkout_resumes_from_stock_locked_skips_to_create_session`
- `test_checkout_resumes_from_payment_link_pending_re_calls_create_session`
- `test_checkout_resumes_from_pending_returns_existing_payment_link`

Todos mockean HTTP vía pytest_httpx (no MagicMock del client).

**Implementación (sub-commits)**

Sub-commit A — `OrderRepository.get_active_by_buyer`:
- Modificar: `app/repositories/order_repository.py` — `get_active_by_buyer(buyer_id: str) -> Order | None` con `status IN (INITIATED, STOCK_LOCK_PENDING, STOCK_LOCKED, PAYMENT_LINK_PENDING, PENDING)`, eager-load `_items`

Sub-commit B — `CheckoutService`:
- Crear: `app/services/checkout_service.py` — `CheckoutService(order_repo, cart_client, products_client, payments_client, db: Session)` con `checkout(buyer: User, shipping_address: str) -> tuple[int, str]`

**Commits:**
```
feat(orders): add OrderRepository.get_active_by_buyer
feat(orders): add CheckoutService with saga and resume logic
```

---

### CP-2.4 — POST /orders/checkout — schemas + router + tests

**Estado:** completed

**Tests a escribir — Capa Router (`tests/api/routers/test_checkout_router.py`)**
- `test_post_checkout_returns_200_with_order_id_and_payment_link`
- `test_post_checkout_returns_409_when_stock_insufficient`
- `test_post_checkout_returns_502_when_cart_unavailable`
- `test_post_checkout_returns_502_when_products_returns_500`
- `test_post_checkout_returns_502_when_payments_unavailable_and_stock_is_not_released` ← verifica que `mock_stock_release` NO fue llamado (ADR-003: saga retiene estado, no compensa inmediatamente)
- `test_post_checkout_returns_400_when_shipping_address_missing`
- `test_post_checkout_returns_400_when_shipping_address_empty`
- `test_post_checkout_returns_400_when_user_profile_id_header_missing`

Setup: usar fixtures `mock_cart_get`, `mock_stock_lock`, `mock_payments_create_session` del conftest.

Request: `{"shippingAddress": "string"}` (requerido, no vacío).
Response 200: `{"orderId": int, "paymentLink": "https://..."}`.

**Implementación**
- Crear: `app/api/schemas/checkout_schemas.py` — `CheckoutRequestSchema` (con `model_validator` no-vacío) + `CheckoutResponseSchema`
- Modificar: `app/api/routers/order_router.py` — agregar `POST /checkout`
- Modificar: `app/api/dependencies/` — dependency para `CheckoutService`
- Modificar: `app/main.py` — registrar `ServiceUnavailableError` → 502 en exception handlers

**Mensaje del commit**

```
feat(orders): historia 11 - POST /orders/checkout
```

---

### CP-2.5 — Payment callback service + router + tests + TODO Plan 2 replacements

**Estado:** in_progress — sub-commits A (service + tests) y B (router + tests) completados. Falta: sub-commit C (TODO Plan 2 replacements).

Callback de Pagos en `CheckoutService.handle_payment_callback`:
- Si ya CONFIRMED o REJECTED: no-op (deduplicación por business-state)
- Si `result=CONFIRMED`: `advance_to_confirmed()` + crear Fulfillment por seller + `clear_cart(buyer_id)` + commit
- Si `result=REJECTED`: `advance_to_rejected()` + `release_stock(order_id)` + commit

**Tests a escribir — Capa Service** (en `tests/services/test_checkout_service.py`)
- `test_handle_payment_confirmed_advances_order_to_confirmed`
- `test_handle_payment_confirmed_creates_one_fulfillment_per_seller`
- `test_handle_payment_confirmed_clears_cart`
- `test_handle_payment_rejected_advances_order_to_rejected`
- `test_handle_payment_rejected_releases_stock`
- `test_handle_payment_callback_is_noop_when_already_confirmed`
- `test_handle_payment_callback_is_noop_when_already_rejected`
- `test_handle_payment_callback_raises_not_found_when_order_does_not_exist`

**Tests a escribir — Capa Router (`tests/api/routers/test_internal_router.py`)**
- `test_post_payment_callback_confirmed_returns_200_and_order_is_confirmed` ← llama GET /orders/{id} para verificar CONFIRMED
- `test_post_payment_callback_rejected_returns_200_and_stock_is_released` ← verifica que `mock_stock_release` fue llamado
- `test_post_payment_callback_rejected_and_order_is_rejected` ← llama GET /orders/{id} para verificar REJECTED
- `test_post_payment_callback_is_idempotent_when_already_confirmed`
- `test_post_payment_callback_returns_404_when_order_not_found`
- `test_post_payment_callback_returns_502_when_cart_unavailable`
- `test_post_payment_callback_returns_502_when_products_unavailable`

**Reemplazos de `# TODO Plan 2`**

| Archivo | Acción |
|---|---|
| `tests/api/routers/test_order_router.py:34` | Setup con `POST /orders/checkout` + fixtures httpx |
| `tests/api/routers/test_order_router.py:52` | Setup con `POST /internal/orders/{id}/payment-callback` |
| `tests/api/routers/test_fulfillment_router.py:29` | Setup con `POST /orders/checkout` |
| `tests/api/routers/test_fulfillment_router.py:46` | Setup con `POST /internal/orders/{id}/payment-callback` |
| `tests/services/test_order_service.py:35` | Mantener `repo.save()` — `OrderService` no es dueño de la creación. Actualizar comentario. |
| `tests/services/test_fulfillment_service.py:37` | `checkout_service.checkout(buyer, address)` con pytest_httpx |
| `tests/services/test_fulfillment_service.py:54` | `checkout_service.handle_payment_callback(order_id, "CONFIRMED", ...)` con pytest_httpx |

**Implementación**
- Modificar: `app/services/checkout_service.py` — agregar `handle_payment_callback(order_id, result, event_id) -> None`
- Agregar `clear_cart(buyer_id) -> None` a `CartClient` + fixture `mock_cart_clear` en conftest
- Crear: `app/api/schemas/payment_callback_schemas.py` — `PaymentCallbackRequestSchema(event_id, result)`
- Crear: `app/api/routers/internal_router.py` — `POST /internal/orders/{order_id}/payment-callback`
- Modificar: `app/main.py` o `routes.py` — incluir `internal_router`

**Commits:**
```
feat(orders): add payment callback handling to CheckoutService
feat(orders): historia 11 - POST /internal/orders/{order_id}/payment-callback
refactor(tests): replace TODO Plan 2 markers with proper endpoint/service setup
```

---

### CP-2.6 — Revisión cruzada historia 11

**Estado:** completed

Re-leer CAs 1–7 del enunciado (líneas 570–603 de `docs/enunciado.md`) y mapear cada uno a un test.

| CA | Test(s) | Status |
|---|---|---|
| CA 1 — checkout exitoso | `test_checkout_creates_new_order_for_buyer` + `test_handle_payment_callback_confirmed_*` (3) + `test_post_checkout_returns_200_*` + `test_post_payment_callback_confirmed_*` | ✅ |
| CA 2 — pago rechazado | `test_handle_payment_callback_rejected_*` (2) + `test_post_payment_callback_rejected_*` (2). "Carrito no se vacía" cubierto implícitamente: tests de REJECTED no tienen `mock_cart_clear` | ✅ |
| CA 3 — stock insuficiente | `test_checkout_raises_conflict_when_stock_insufficient` + `test_post_checkout_returns_409_when_stock_insufficient` | ✅ |
| CA 4 — concurrencia | `TestOrderRepository`: `test_unique_index_prevents_two_pending_orders_for_same_buyer` + dos tests del índice parcial. Escenario de dos compradores distintos cubierto por CA 3 (Products devuelve 409) | ✅ |
| CA 5 — idempotencia | `test_checkout_resumes_when_lock_failed_on_first_attempt` + `test_checkout_resumes_when_payments_failed_after_lock_on_first_attempt` + `test_checkout_resumes_from_pending_and_returns_existing_payment_link_idempotently` | ✅ |
| CA 6 — shipping address requerida | `test_post_checkout_returns_400_when_shipping_address_missing` + `test_post_checkout_returns_400_when_shipping_address_empty` | ✅ |
| CA 7 — shipping address guardada | `test_get_order_by_id_returns_200_with_full_detail` — body completo incluye `"shippingAddress"` | ✅ |

**Commit:** `test(orders): cover CA 4 gap with partial unique index repo tests`

---

### CP-2.7 — Alineamiento de convenciones en archivos tocados por el plan

**Estado:** completed

Revisar que todos los archivos modificados durante el plan estén alineados con las convenciones acordadas. Checklist por archivo:

**Modelos de dominio** (`app/repositories/models/order.py`, `fulfillment.py`, `order_item.py`):
- [ ] `from __future__ import annotations` al tope de cada archivo con tipos circulares
- [ ] Anotaciones sin comillas (ej. `def fn(x: Order) -> None`, no `"Order"`)
- [ ] Renombrar secciones: `MUTATIONS` → `MANAGING`, `DERIVED` → `QUERYING`
- [ ] Sin `@property` — todo es método ✅ ya cumple
- [ ] `created_at`/`updated_at` seteados en `__init__` sin parámetro externo ✅ ya cumple

**Services** (`order_service.py`, `fulfillment_service.py`, `checkout_service.py`):
- [ ] Renombrar sección: `ACCESSING` → `QUERYING` (métodos que retornan valores)
- [ ] Ningún service llama `commit()` directamente ✅ ya cumple

**Tests de router** (`test_order_router.py`, `test_fulfillment_router.py`, `test_checkout_router.py`, `test_internal_router.py`):
- [ ] Formato: blank line antes y después del `response = self._client.xxx()`
- [ ] Body completo en un solo `assert response.json() == {...}`
- [ ] Sin acceso directo a repos/DB en setup

**Tests de service** (`test_checkout_service.py`, `test_fulfillment_service.py`, `test_order_service.py`):
- [ ] Setup de estado vía service/checkout_service, nunca vía repo.save() directo
- [ ] Sin MagicMock del client — sólo pytest_httpx

**Commit (si hay cambios):** `refactor(orders): align files to project conventions`

---

### CP-2.8 — Reflexión HTTP mocking + cierre

**Estado:** completed

**Parte A — Reflexión sobre el patrón de HTTP mocking**

Al terminar de implementar todos los CPs, hacer una revisión activa del patrón de fixtures:
1. ¿Son cómodas de usar? ¿Se repiten patrones que podrían simplificarse?
2. ¿Los tests quedaron acoplados a la implementación interna del client en lugar de al contrato HTTP?
3. ¿Los nombres de las fixtures expresan la intención del escenario?
4. ¿Falta algún helper para simular secuencias típicas (ej. "mock un checkout exitoso completo")?

El usuario compartirá un modelo de mejora en este punto. Aplicar lo que corresponda antes del commit de cierre.

**Parte B — Cierre**
- Makefile: `--cov-fail-under=60` → `--cov-fail-under=65`
- `docs/orders_roadmap.md`: marcar Plan 2 ✅
- Frontmatter del plan: `estado: cerrado`, `fecha_cierre`, lista de hashes
- Lecciones aprendidas → CLAUDE.md / README.md / memory

**Commit:** `docs(orders): close plan 2 - checkout`

---

## Definition of Done

- `make test` verde, cobertura ≥ **65%**
- `make check` verde
- Los 7 CAs de historia 11 tienen al menos un test (tabla CP-2.6 completa)
- `docs/orders_roadmap.md` marca Plan 2 ✅
- Todos los CPs `[x]` y `Estado: completed`
- Todos los `# TODO Plan 2` reemplazados o con comentario actualizado

## Threshold de coverage

- Al arrancar: **60%** (heredado de Plan 1)
- Al cerrar: **65%** (subir en CP-2.7)
- Trayectoria: P0 → 50% / P1 → 60% / **P2 → 65%** / P3 → 67% / P4 → 70%

## Fuera de alcance

- TTL de órdenes PENDING (ADR-004, postergado)
- Optativas 34–37
- GET /sales/me (Plan 3)
- GET /admin/orders / GET /admin/orders/{id} (Plan 4)
- Idempotencia de Productos en `lock_stock`/`release_stock` — pendiente de decisión futura

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 2.1 | feat | `feat(orders): add checkout saga states and Order transition methods` | f8afd89 |
| 2.2 | feat | `feat(orders): add Cart, ProductsStock, and Payments HTTP clients with conftest fixtures` | |
| 2.3a | feat | `feat(orders): add OrderRepository.get_active_by_buyer` | |
| 2.3b | feat | `feat(orders): add CheckoutService with saga and resume logic` | |
| 2.4 | feat | `feat(orders): historia 11 - POST /orders/checkout` | |
| 2.5a | feat | `feat(orders): add payment callback handling to CheckoutService` | |
| 2.5-arch | refactor | `refactor(orders): delegate order and fulfillment persistence from CheckoutService to domain services` | |
| 2.5b | feat | `feat(orders): historia 11 - POST /internal/orders/{order_id}/payment-callback` | |
| 2.5c | refactor | `refactor(tests): replace TODO Plan 2 markers with proper endpoint/service setup` | |
| 2.6 | test | `test(orders): cover CA 4 gap with partial unique index repo tests` | |
| 2.7 | refactor | `refactor(orders): align files to project conventions` | |
| 2.8a | test | `test(orders): introduce CartAPIResponseBuilder for ambient cart mock` | |
| 2.8b | test | `test(orders): extend response builder pattern to Products and Payments mocks` | |
| 2.8c | docs | `docs(orders): close plan 2 - checkout` | |

## Deuda técnica detectada durante ejecución

**Arquitectura de services — OrderService como único dueño de la persistencia de órdenes:** ✅ Resuelto entre CP-2.5A y CP-2.5B.
`CheckoutService` ahora delega toda la persistencia de órdenes y fulfillments a `OrderService` y `FulfillmentService`. El constructor de `CheckoutService` recibe `order_service` y `fulfillment_service` en lugar de `db_session`. Se agregaron 6 métodos a `OrderService` (`get_order_by_id`, `get_active_pending_order_for_buyer`, `create_pending_order`, `add_item_to_order`, `confirm_order`, `reject_order`) y `create_fulfillment_for_seller` a `FulfillmentService`.

## Notas de ejecución

**Deuda externa — Cart service:** el schema de `CartItemResponseSchema` no incluye `sellerId`. Para CP-2.5 (crear un fulfillment por seller) necesitamos ese campo. Decisión: ir por opción 1 — pedirle al equipo de Cart que agregue `sellerId` al response de `GET /carts/me` y `DELETE /carts/me`. Mientras tanto, el `CartItem` de nuestro client reserva el campo como `seller_id: str` y se asume que estará disponible cuando se integre de verdad.

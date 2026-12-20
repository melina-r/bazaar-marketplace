---
estado: cerrado
plan: fix-order-status-filter
nombre: Fix filtro de órdenes por DELIVERED y CONFIRMED
fecha_inicio: 2026-06-21
fecha_cierre: 2026-06-21
commits: [6e17ffd]
---

# Plan — Fix: filtro de órdenes por `DELIVERED` y `CONFIRMED`

## Progreso

- [x] CP.1 — Filtro de status en el repo respeta `display_status()` (DELIVERED vs CONFIRMED)

## Contexto

Reporte de bug confirmado: `Order.status` (columna persistida) y `Order.display_status()` (derivado: `CONFIRMED` + todos los fulfillments `DELIVERED` → `DELIVERED`) divergen, pero el filtro `?status=...` de `GET /orders/me` y `GET /admin/orders` compara contra la columna persistida (`Order._status == status` en `OrderRepository.list_by_buyer` y `list_all`), mientras que el listado **muestra** `display_status()` (`OrderSummaryResponseSchema` ya usa `order.display_status()`).

Consecuencia concreta:
- `?status=DELIVERED` → **0 resultados siempre**, aunque el listado sin filtro muestre órdenes con `"status": "DELIVERED"`.
- `?status=CONFIRMED` → devuelve de más: incluye órdenes que la propia respuesta etiqueta como `DELIVERED`.

Confirmado que el problema es específico de `Order` (por la relación con `Fulfillment`) y **no aplica a `Fulfillment`/`sales`**, porque `Fulfillment.status()` no tiene un estado derivado — su columna persistida es directamente lo que se muestra.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Filtro roto | `Order._status == status` directo, en dos lugares | `app/repositories/order_repository.py:71-72` (`list_by_buyer`), `:85-86` (`list_all`) |
| `display_status()` | Lógica de derivación a replicar como cláusula SQL | `app/repositories/models/order.py:113-121` (`display_status`, `_all_fulfillments_delivered`) |
| `OrderSummaryResponseSchema` / `OrderDetailResponseSchema` | Ya usan `display_status()` correctamente — no se tocan | `app/api/schemas/order_schemas.py:74,98` |
| `list_by_buyer` sin eager-load de fulfillments | A diferencia de `list_all` (que sí hace `selectinload(Order._fulfillments)`), `list_by_buyer` no lo hace — N+1 al serializar `display_status()` de cada orden de la lista. Se agrega en este mismo fix. | `app/repositories/order_repository.py:63-75` |
| Tests faltantes | Ningún test cubre filtrar por `DELIVERED`, ni el caso "hay una orden `DELIVERED` y se filtra por `CONFIRMED`" | `tests/services/test_order_service.py`, `tests/api/routers/test_order_router.py`, `tests/api/routers/test_admin_router.py` |
| Helpers para crear una orden `DELIVERED` en tests de service | No existen — hay que armarlos con `FulfillmentService` (crear fulfillment + prepare + ship + confirm_delivery), siguiendo el patrón ya usado en los tests de router (`test_get_order_by_id_returns_display_status_delivered_when_all_fulfillments_delivered`) | `tests/api/routers/test_order_router.py:295-313` (referencia del flujo HTTP equivalente) |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| Cómo filtrar por `DELIVERED`/`CONFIRMED` en SQL | Subquery correlacionado contra `fulfillments` (`EXISTS` / `NOT EXISTS`), encapsulado en un helper privado del repo reusado por `list_by_buyer` y `list_all`. Los demás estados (`PENDING`, `REJECTED`, `CANCELLED`, `REFUND_*`) siguen con `Order._status == status` simple — `display_status()` solo diverge para `CONFIRMED`. |
| Eager-loading en `list_by_buyer` | Se agrega `selectinload(Order._fulfillments)` (ya existe en `list_all`) — evita N+1 al serializar `display_status()` de cada orden de la lista, y de paso es necesario para que el modelo tenga los fulfillments cargados de forma consistente con `list_all`. |

## Checkpoints

---

### CP.1 — Filtro de status en el repo respeta `display_status()`

**Estado:** completed

**Idea / Por qué**

Único CP — el fix vive enteramente en la capa de repositorio (construcción de query), reusado por ambos métodos de listado. No hay cambios de service ni de router (los query params y schemas ya están bien).

**Tests a escribir (TDD)**

_Capa Service_ (`tests/services/test_order_service.py`)
- Nuevo helper `_delivered_order(buyer_id=None) -> Order`: crea una orden `CONFIRMED` (reusa `self._order(...)`), arma un `Fulfillment` con `FulfillmentService(db_session=self._db_session)` (`create_fulfillment_for_seller` → `prepare` → `ship` → `confirm_delivery`), devuelve la orden recargada del repo.
- `test_list_my_orders_filters_by_delivered` — una orden `CONFIRMED` sin entregar + una `_delivered_order()`; filtrar por `DELIVERED`; esperar solo la entregada, con `display_status() == DELIVERED`.
- `test_list_my_orders_filters_by_confirmed_excludes_delivered` — mismo setup; filtrar por `CONFIRMED`; esperar solo la NO entregada.
- `test_admin_list_orders_filters_by_delivered` y `test_admin_list_orders_filters_by_confirmed_excludes_delivered` — mismos dos casos para `admin_list_orders`.

_Capa Router_ (`tests/api/routers/test_order_router.py`, `tests/api/routers/test_admin_router.py`)
- `test_get_orders_me_filters_by_delivered_status` — usar el flujo HTTP ya existente en `test_get_order_by_id_returns_display_status_delivered_when_all_fulfillments_delivered` (checkout + payment-callback CONFIRMED + prepare/ship/confirm-delivery) para armar una orden entregada, más una `_confirmed_order_id` sin entregar; `GET /orders/me?status=DELIVERED` devuelve solo la entregada; `GET /orders/me?status=CONFIRMED` devuelve solo la otra.
- Análogo en `test_admin_router.py` para `GET /admin/orders?status=...`.

**Implementación**

- `app/repositories/order_repository.py`:
  - Imports nuevos: `from sqlalchemy import and_, exists, not_`, `from app.repositories.models.fulfillment import Fulfillment`, `from app.services.models.fulfillment_status import FulfillmentStatus`.
  - Nuevo método privado:
    ```python
    def _all_fulfillments_delivered_clause(self):
        has_fulfillments = exists().where(Fulfillment._order_id == Order._id)
        has_undelivered = exists().where(
            Fulfillment._order_id == Order._id,
            Fulfillment._status != FulfillmentStatus.DELIVERED,
        )
        return and_(has_fulfillments, not_(has_undelivered))

    def _clause_for_status(self, status: OrderStatus):
        if status == OrderStatus.DELIVERED:
            return and_(Order._status == OrderStatus.CONFIRMED, self._all_fulfillments_delivered_clause())
        if status == OrderStatus.CONFIRMED:
            return and_(Order._status == OrderStatus.CONFIRMED, not_(self._all_fulfillments_delivered_clause()))
        return Order._status == status
    ```
  - `list_by_buyer` y `list_all`: cambiar `query.filter(Order._status == status)` por `query.filter(self._clause_for_status(status))`.
  - `list_by_buyer`: agregar `.options(selectinload(Order._fulfillments))` a la query (ya importa `selectinload`).

**Mensaje del commit (propuesta)**

```
fix(orders): filter orders by DELIVERED/CONFIRMED using display_status

- DELIVERED and CONFIRMED diverge from the persisted status column
  whenever an order's fulfillments are all delivered
- add a correlated EXISTS clause shared by list_by_buyer and list_all
- eager-load fulfillments in list_by_buyer to avoid N+1 on display_status
```

---

## Definition of Done

- `make test` verde, cobertura ≥ 70%.
- Los 4 tests de service + 2 de router nuevos cubren explícitamente `DELIVERED` y `CONFIRMED` con fulfillments entregados.
- Confirmado (en hallazgos) que `Fulfillment`/`sales` no tiene el mismo problema — no requiere cambios.

## Verificación

- `make test-only ARGS="tests/services/test_order_service.py tests/api/routers/test_order_router.py tests/api/routers/test_admin_router.py"`.
- Manual: con `make run-dev`, armar una orden entregada end-to-end y confirmar que `GET /orders/me?status=DELIVERED` la devuelve y `GET /orders/me?status=CONFIRMED` no.

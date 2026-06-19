---
estado: cerrado
plan: 4
nombre: Admin y Métricas (correcciones post-rebase)
fecha_inicio: 2026-06-04
fecha_cierre: 2026-06-04
commits: []
---

# Plan 4 — Admin y Métricas

## Progreso

- [x] CP-4.1 — `total_amount_transacted` en métricas de órdenes (historia 21 CA 3)
- [x] CP-4.2 — Corregir wildcards circulares en tests de admin
- [x] CP-4.3 — Test 404 para `GET /admin/orders/{id}/history`

## Contexto

El equipo implementó las vistas de admin (Historia #20) y las métricas del sistema (Historia #21) en un rebase. La auditoría del código detectó tres problemas:

1. **CA 3 de Historia #21 faltante**: `GET /metrics/orders` no retorna el monto total transaccionado en el período — solo cuenta órdenes, no suma montos.
2. **Tests con wildcards circulares en `test_admin_router.py`**: assertions como `"data": response.json()["data"]` siempre pasan y no verifican nada del contenido.
3. **Test de 404 faltante**: `GET /admin/orders/{id}/history` no tiene test para el caso orden inexistente.

## Objetivo

Completar Historia #21 con el CA faltante (monto transaccionado) y llevar los tests del admin al mismo estándar de calidad que el resto del repo.

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| 20 | Listar órdenes del sistema | Todos (CA 1–4 ya implementados) |
| 21 | Métricas del sistema | CA 2 (ya impl.), CA 5 (ya impl.), **CA 3 completa este plan** |

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `GET /admin/orders` + detalle + historial | ya existe | `app/api/routers/admin_router.py` |
| `GET /metrics/orders` | ya existe (parcial) | `app/api/routers/metrics_router.py` |
| `OrderMetricsResult` | ya existe, sin `total_amount_transacted` | `app/services/models/order_metrics_result.py` |
| `OrderMetricsResponseSchema` | ya existe, sin `totalAmountTransacted` | `app/api/schemas/metrics_schemas.py` |
| Tests admin (router) | ya existen, con wildcards circulares | `tests/api/routers/test_admin_router.py` |
| Tests métricas (service + router) | ya existen | `tests/services/test_order_service.py`, `tests/api/routers/test_metrics_router.py` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Qué significa "monto transaccionado"? | Suma de `total_amount` de todas las órdenes creadas dentro del rango de fechas, sin importar el status. |
| ¿Campo tipo? | `Decimal` — consistente con `Order.total_amount()`. El JSON lo serializa como string numérico con alias `totalAmountTransacted`. |
| ¿Los wildcards de listas enteras son válidos? | No. Solo wildcards de campos individuales dinámicos (IDs, timestamps) con `is not None` posterior. Lista entera como `"data": response.json()["data"]` siempre pasa — reemplazar por estructura con campos conocidos. |

## Checkpoints

---

### CP-4.1 — `total_amount_transacted` en métricas de órdenes

**Estado:** completed

**Idea / Por qué**

CA 3 de Historia #21 exige el monto total transaccionado por período. La query actual solo lee `_status` y `_created_at`; hay que agregar `_total_amount` y sumarlo.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service — ya escritos en `tests/services/test_order_service.py`:_
- `test_get_order_metrics_includes_total_amount_transacted` — 2 órdenes con totales conocidos (75.50 + 124.50); verifica `total_amount_transacted() == Decimal("200.00")`.
- `test_get_order_metrics_amount_excludes_orders_outside_date_range` — orden fuera del rango; verifica `total_amount_transacted() == Decimal("0")`.

_Capa Router — ya actualizado en `tests/api/routers/test_metrics_router.py`:_
- `test_get_order_metrics_returns_200_with_aggregates` — incluye `"totalAmountTransacted"` en el body assertion con wildcard + `is not None`.

**Implementación**

- `app/services/models/order_metrics_result.py`:
  - Agregar `from decimal import Decimal`.
  - Agregar `total_amount_transacted: Decimal` al `__init__` y al atributo privado.
  - Agregar accessor `total_amount_transacted() -> Decimal`.

- `app/repositories/order_repository.py` — método `get_order_metrics`:
  - Cambiar query a `self._db.query(Order._status, Order._created_at, Order._total_amount)`.
  - Desempaquetar tres valores en el for: `for status, created_at, total_amount in rows`.
  - Acumular `total_amount_transacted += Decimal(str(total_amount))`.
  - Agregar `from decimal import Decimal` si no está.
  - Pasar `total_amount_transacted` al constructor de `OrderMetricsResult`.

- `app/api/schemas/metrics_schemas.py` — `OrderMetricsResponseSchema`:
  - Agregar `from decimal import Decimal`.
  - Agregar campo `total_amount_transacted: Decimal`.
  - Actualizar `from_model` para incluirlo.

**Mensaje del commit (propuesta)**

```
feat(orders): add total_amount_transacted to order metrics (historia 21 CA3)
```

---

### CP-4.2 — Corregir wildcards circulares en tests de admin

**Estado:** completed

**Idea / Por qué**

Los tests de éxito en `test_admin_router.py` usan `"data": response.json()["data"]` como wildcard de lista entera, lo que nunca falla y no verifica el contenido. Hay que reemplazar por la estructura completa de cada elemento con campos conocidos y wildcards solo en IDs/timestamps.

**Tests a modificar** (no hay código de producción nuevo):

En `tests/api/routers/test_admin_router.py`:

- `test_admin_list_orders_returns_200_with_all_orders_across_buyers`:
  - Extraer `data = response.json()["data"]` antes del assert.
  - Reemplazar `"data": response.json()["data"]` por lista con estructura de cada item (`id`, `buyerId`, `totalAmount`, `status`, `createdAt` como wildcards individuales donde corresponde).
  - Mantener `assert {order["buyerId"] for order in data} == {"buyer_001", "buyer_002"}`.
  - Agregar `assert all(order["totalAmount"] is not None for order in data)`.

- `test_admin_list_orders_filters_by_status`: mismo patrón.

- `test_admin_get_order_returns_200_with_full_detail`:
  - `totalAmount`, `createdAt`, `updatedAt`, `items`, `fulfillments` son campos con wildcard válido (dinámicos o listas complejas) — mantener como wildcards individuales.
  - Agregar `is not None` para cada uno.
  - Agregar `len(response.json()["items"]) == 1` y `response.json()["items"][0]["sellerId"] == "seller_001"`.
  - Agregar `len(response.json()["fulfillments"]) == 1` y `response.json()["fulfillments"][0]["sellerId"] == "seller_001"`.

- `test_admin_get_order_history_returns_200_with_merged_timeline`:
  - `actorType`, `actorId`, `createdAt` dentro de cada evento son wildcards individuales válidos.
  - Agregar `assert response.json()["events"][i]["actorType"] is not None` para los dos eventos.
  - Agregar ídem para `actorId` y `createdAt`.

**Mensaje del commit (propuesta)**

```
refactor(tests): fix circular wildcards in admin router tests
```

---

### CP-4.3 — Test 404 para historial de orden admin

**Estado:** completed

**Idea / Por qué**

El endpoint `GET /admin/orders/{id}/history` no tiene test para orden inexistente. El caso análogo en `GET /admin/orders/{id}` sí lo tiene.

**Tests a escribir** en `tests/api/routers/test_admin_router.py`, al final de la sección de history:

```python
def test_admin_get_order_history_returns_404_when_order_does_not_exist(self) -> None:
    response = self._client.get(
        "/admin/orders/9999/history", headers=self._admin_headers()
    )

    assert response.url == f"{APPLICATION_URL}/admin/orders/9999/history"
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert response.headers["Content-Type"] == "application/problem+json"
    assert response.json() == {
        "type": "about:blank",
        "title": "Not Found",
        "status": status.HTTP_404_NOT_FOUND,
        "detail": "Order 9999 not found",
        "instance": "/admin/orders/9999/history",
    }
```

No hay código de producción nuevo — el endpoint ya levanta `NotFoundError` desde el repo.

**Mensaje del commit (propuesta)**

```
test(orders): add 404 test for admin order history endpoint
```

---

## Definition of Done del plan

- `GET /metrics/orders` retorna `totalAmountTransacted` ✅
- Ningún assert de `test_admin_router.py` usa wildcards circulares para listas enteras ✅
- Wildcards individuales tienen `is not None` correspondiente ✅
- `GET /admin/orders/9999/history` → 404 testeado ✅
- `make test` verde, cobertura ≥ 70% ✅
- `make check` verde (Ruff + Mypy) ✅
- Todos los CPs marcados `[x]` en la sección Progreso ✅

## Threshold de coverage del plan

- Threshold mínimo al arrancar: **70%** (ya alcanzado en Plan 3).
- Threshold mínimo al cerrar: **70%**.

## Fuera de alcance del plan

- Historia #21 CA 1 (usuarios registrados) — es responsabilidad del servicio Profiles.
- Historia #21 CA 4 (productos más vendidos) — es responsabilidad del servicio Productos.
  > **Revisado 2026-06-19**: esta asignación se revirtió. Productos no tiene visibilidad de qué se vendió realmente (eso vive en `order_items` de Órdenes), así que el ranking se implementó en Órdenes. Ver [plan-top-selling-products](plan-top-selling-products.md).
- Refactorizar la duplicación en `_build_order_history_events` — deuda técnica menor, va en sweep final.

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 4.1 | feat | `feat(orders): add total_amount_transacted to order metrics (historia 21 CA3)` | — |
| 4.2 | refactor | `refactor(tests): fix circular wildcards in admin router tests` | — |
| 4.3 | test | `test(orders): add 404 test for admin order history endpoint` | — |

## Notas de ejecución

- CP-4.1: tests de service y router escritos antes de la implementación. Verificar rojo con `make test-only ARGS="tests/services/test_order_service.py::TestOrderService::test_get_order_metrics_includes_total_amount_transacted tests/api/routers/test_metrics_router.py::TestOrderMetricsRouter::test_get_order_metrics_returns_200_with_aggregates"`.

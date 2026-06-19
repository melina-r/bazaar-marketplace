---
estado: cerrado
plan: top-selling-products
nombre: top-selling-products
fecha_inicio: 2026-06-19
fecha_cierre: 2026-06-19
commits: [5b25d42, 48ee93c, 455fc62, 0f96308, f702c81]
---

> Nota: el plan original de este archivo ("admin-order-search", historia 20 CA1) ya se cerró y commiteó (`5d8cc87`, `d773611`, ver `docs/plans/plan-admin-order-search.md`). Este archivo se reutiliza para el siguiente plan de la misma sesión: historia 21 CA4.

# Plan — Productos más vendidos (historia 21, CA4)

## Progreso

- [x] CP-1 — Modelo `ProductSalesEntry` + repository (`get_top_selling_products`)
- [x] CP-2 — Service `get_top_selling_products` (con tests)
- [x] CP-3 — Schemas de respuesta
- [x] CP-4 — Router `GET /metrics/top-products` (con tests)

> Ejecución paso a paso: se hace una pausa después de cada CP para que el usuario revise el commit antes de seguir con el siguiente. No se avanza al CP N+1 sin confirmación.

## Contexto

La historia 21 "Métricas del sistema" (`docs/enunciado.md:1062-1094`, 5pts, obligatoria) tiene 5 CA. CA2, CA3 y CA5 (órdenes por estado/período, monto transaccionado, evolución temporal) ya están implementados y cerrados en Plan 4 vía `GET /metrics/orders`. CA1 (usuarios registrados) es responsabilidad de Profiles.

CA4 ("productos más vendidos") estaba documentado como responsabilidad de **Productos** (`docs/plans/plan-4-admin-metricas.md`, `docs/orders_roadmap.md:218`). Se revisa esa asignación: Productos no tiene visibilidad de qué se vendió realmente (eso vive en `order_items` de Órdenes), así que el ranking se calcula acá. Se confirmó con el usuario:

- **No hace falta integrar con Productos**: `OrderItem` ya guarda un snapshot de `title` al momento de la venta (`app/repositories/models/order_item.py`), así que el ranking no depende de que el producto siga existiendo ni de una llamada HTTP a Productos. Si más adelante se necesita categoría/imagen actual, se agrega en una iteración posterior (Productos ya expone `GET /products?ids=...` para eso, confirmado en `bazaar-products/app/api/routers/product_router.py:121-139`).
- **Solo cuentan como "venta" las órdenes en `CONFIRMED`**: mismo criterio que CA3 ("órdenes confirmadas"). Se excluyen `PENDING`, `REJECTED`, `CANCELLED`, `REFUND_IN_PROGRESS` y `REFUND_PROCESSED`.
- **Paginado, no un `limit` fijo**: igual que `/admin/orders`, usa `page`/`pageSize` + `PaginationResponseSchema` (`app/api/schemas/pagination_response_schemas.py`) en lugar de un tope ad-hoc. Más consistente con el resto del admin y permite navegar rankings largos.

El patrón base es el mismo que `OrderService.get_order_metrics` / `OrderRepository.get_order_metrics` (`app/services/order_service.py:71-82`, `app/repositories/order_repository.py:114-141`): admin-only, rango de fechas validado, agregación en Python (no `GROUP BY` SQL) sobre las filas leídas. La paginación sigue el patrón de `admin_list_orders`/`list_all` (`page`/`page_size` → `limit`/`offset`, retorno `(items, total)`).

## Objetivo

Exponer `GET /metrics/top-products`: ranking paginado de productos por unidades vendidas en un rango de fechas, calculado 100% desde datos propios de Órdenes (sin llamar a Productos).

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| 21 | Métricas del sistema | CA4 (productos más vendidos) — completa la parte de Órdenes de la historia 21 |

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `OrderItem` con `product_id`, `title` (snapshot), `quantity` | ya existe | `app/repositories/models/order_item.py` |
| Patrón de agregación admin-only por rango de fechas | ya existe (`get_order_metrics`) | `app/services/order_service.py:71-82`, `app/repositories/order_repository.py:114-152` |
| Patrón de paginación `page`/`pageSize` → `(items, total)` | ya existe (`admin_list_orders`/`list_all`) | `app/services/order_service.py:50-61`, `app/repositories/order_repository.py:76-96` |
| `PaginationResponseSchema` | ya existe, reusar tal cual | `app/api/schemas/pagination_response_schemas.py` |
| Router `/metrics/orders` (tags Metrics) | ya existe, mismo router a extender | `app/api/routers/metrics_router.py` |
| Query agregada sobre `OrderItem` (groupby product_id) | falta | `app/repositories/order_repository.py` |
| `ProductsClient` (bulk lookup) | no se necesita para este plan | `app/clients/products_client.py` (solo stock lock/release) |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Enriquecer con datos de Productos (bulk)? | No — alcanza con el snapshot de `order_items` (mínimo viable) |
| ¿Qué órdenes cuentan como "venta"? | Solo `status == CONFIRMED` |
| ¿Cómo se agrega? | En Python, mismo patrón que `get_order_metrics` (no SQL `GROUP BY`) |
| Nombre del endpoint | `GET /metrics/top-products`, mismo router que `/metrics/orders` |
| ¿Top-N fijo o paginado? | Paginado: `page`/`pageSize` + `PaginationResponseSchema`, igual que `/admin/orders` |
| Granularidad de ejecución | 4 CPs, un commit por capa (repo → service → schemas → router), pausa entre cada uno |

## Checkpoints

---

### CP-1 — Modelo `ProductSalesEntry` + repository

**Estado:** completed

**Idea / Por qué**

Primer paso sin tests propios (igual que `list_all`/`get_order_metrics`, que no tienen tests de repository dedicados — su cobertura llega vía los tests de service del CP-2). Se deja revisar el query y el modelo antes de seguir.

**Implementación**

- `app/services/models/product_sales_entry.py` (nuevo): objeto rich (no dataclass), `_product_id`, `_title`, `_units_sold` privados, accessors `product_id()`, `title()`, `units_sold()`.
- `app/repositories/order_repository.py`: nuevo método en la sección `QUERYING - METRICS`:
  ```python
  def get_top_selling_products(
      self, start_date: datetime, end_date: datetime, limit: int, offset: int
  ) -> tuple[list[ProductSalesEntry], int]:
  ```
  Join `Order`/`OrderItem`, filtro `Order._status == OrderStatus.CONFIRMED` + rango de fechas. Agregación en Python: dict `product_id -> [title, units_sold]` (último `title` visto), lista ordenada desc por `units_sold`, `total = len(lista completa)`, slice `[offset:offset+limit]`.

**Mensaje del commit (propuesta)**

```
feat(orders): add get_top_selling_products query to order repository
```

---

### CP-2 — Service `get_top_selling_products`

**Estado:** completed

**Idea / Por qué**

Mismas validaciones que `get_order_metrics` (admin + `end_date >= start_date`), conversión `page`/`page_size` → `limit`/`offset` igual que `admin_list_orders`. Acá sí van tests, con DB real (sin mockear el repo), siguiendo la convención del equipo.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service (lógica de negocio)_
- `test_get_top_selling_products_returns_products_ordered_by_quantity_desc` — 2+ productos con distinta cantidad vendida, verifica orden descendente y `units_sold` correcto.
- `test_get_top_selling_products_excludes_orders_outside_date_range` — una orden fuera del rango no debe contar.
- `test_get_top_selling_products_only_counts_confirmed_orders` — items de una orden `PENDING`/`REJECTED`/`CANCELLED` no deben sumar al ranking.
- `test_get_top_selling_products_paginates_results` — con `page_size=1`, `page=1` devuelve el primero y `total` refleja el conteo completo de productos distintos.
- `test_get_top_selling_products_rejects_non_admin` — `PermissionsError`.
- `test_get_top_selling_products_raises_on_inverted_date_range` — `DomainError`.

**Implementación**

- `app/services/order_service.py`: nuevo método en `QUERYING - METRICS`:
  ```python
  def get_top_selling_products(
      self, user: User, start_date: datetime, end_date: datetime, page: int, page_size: int
  ) -> tuple[list[ProductSalesEntry], int]:
  ```
  Valida admin + rango de fechas (igual que `get_order_metrics`), convierte `page`/`page_size` a `limit`/`offset` (igual que `admin_list_orders`), delega al repo del CP-1.

**Mensaje del commit (propuesta)**

```
feat(orders): rank top selling products by quantity
```

---

### CP-3 — Schemas de respuesta

**Estado:** completed

**Idea / Por qué**

Solo schemas, sin lógica — no se testean aislados (cobertura llega con los tests de router del CP-4). Separado para que el diff de CP-4 sea solo el endpoint.

**Implementación**

- `app/api/schemas/metrics_schemas.py`: agregar
  - `ProductSalesEntrySchema` (`product_id: str` alias `productId`, `title: str`, `units_sold: int` alias `unitsSold`), con `from_model`.
  - `TopSellingProductsResponseSchema` (`data: list[ProductSalesEntrySchema]`, `pagination: PaginationResponseSchema`), siguiendo el mismo patrón que `OrdersListResponseSchema`.

**Mensaje del commit (propuesta)**

```
feat(orders): add response schemas for top selling products
```

---

### CP-4 — Router `GET /metrics/top-products`

**Estado:** completed

**Idea / Por qué**

Expone CP-2 + CP-3 vía HTTP, mismo router y estilo que `GET /metrics/orders` (`app/api/routers/metrics_router.py`), paginación construida igual que en `admin_router.py:admin_list_orders` (cálculo de `total_pages`/`has_more`).

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Router (HTTP, contrato de API)_
- `test_get_top_selling_products_returns_200_with_ranking` — body completo, productos ordenados por `unitsSold` desc, `pagination` con valores correctos.
- `test_get_top_selling_products_returns_403_when_not_admin`.
- `test_get_top_selling_products_returns_400_when_start_date_missing`.
- `test_get_top_selling_products_paginates_with_page_size_query_param` — `?pageSize=1&page=2` devuelve el segundo producto del ranking.

**Implementación**

- `app/api/routers/metrics_router.py`: nuevo endpoint `GET /metrics/top-products` con `start_date`/`end_date` (alias `startDate`/`endDate`, igual que el endpoint existente) y `page`/`page_size` (alias `pageSize`, mismos límites `ge=1`/`le=50` que `admin_list_orders`).

**Mensaje del commit (propuesta)**

```
feat(orders): expose GET /metrics/top-products
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- CA4 de la historia 21 tiene cobertura de test explícita (service + router).
- `make docs` corrido (nuevo endpoint).
- `docs/orders_roadmap.md:218` y `docs/plans/plan-4-admin-metricas.md` actualizados para reflejar que CA4 pasó a ser responsabilidad de Órdenes (no Productos).
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- Enriquecimiento con datos actuales de Productos (categoría, imagen, estado) — explícitamente descartado para este plan; si se necesita, es una iteración futura que reusa `GET /products?ids=...` de Productos.
- Integración service-to-service con un equipo/servicio de Métricas dedicado (decisión arquitectónica O6, Plan 5 del roadmap) — es un tema distinto, bloqueado en coordinación externa, no se toca acá.
- Historia 40 (métricas por categoría) e historia 41 (exportar CSV) — optativas, no se trabajan.

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 1 | feat | `feat(orders): add get_top_selling_products query to order repository` | `5b25d42` |
| 2 | feat | `feat(orders): rank top selling products by quantity` | `48ee93c` |
| 3 | feat | `feat(orders): add response schemas for top selling products` | `455fc62` |
| 4 | feat | `feat(orders): expose GET /metrics/top-products` | `0f96308` |
| — | docs | `docs(orders): regenerate openapi.json for top-products endpoint` | `f702c81` |

## Notas de ejecución

- Esta es una reasignación de responsabilidad (CA4: de Productos a Órdenes) respecto a lo documentado en Plan 4 — registrada en `docs/plans/plan-4-admin-metricas.md` (nota "Revisado 2026-06-19") y en `docs/orders_roadmap.md` (sección 6.5).
- Ejecutado paso a paso, un commit por capa, con pausa y confirmación del usuario (rojo/verde de tests, y revisión del diff) entre cada CP — sin desviaciones respecto al plan aprobado.

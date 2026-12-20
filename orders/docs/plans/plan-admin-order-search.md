---
estado: cerrado
plan: admin-order-search
nombre: Búsqueda por ID en listado admin
fecha_inicio: 2026-06-19
fecha_cierre: 2026-06-19
commits: []
---

# Plan Admin Order Search — Búsqueda por ID en listado admin

> Plan ad-hoc (no numerado), por fuera de la secuencia del roadmap — igual convención que `plan-ttl-pending-orders` / `plan-cleanup-profiles`. No confundir con el "Plan 5 — Métricas" del roadmap, que sigue pendiente.

## Progreso

- [x] CP-1 — Filtro `orderId` en repository + service (`admin_list_orders`)
- [x] CP-2 — Filtro `orderId` en router `GET /admin/orders`

## Contexto

La historia 20 "Listar órdenes del sistema" (`docs/enunciado.md:1032-1059`) ya está implementada y el Plan 4 está cerrado: `GET /admin/orders` (paginado + filtro `status`), `GET /admin/orders/{id}` (detalle) y `GET /admin/orders/{id}/history` existen y tienen tests.

Al revisar la épica desde la perspectiva del front admin, surgió una brecha puntual: el **CA 1** describe que el admin "ingresa el ID de la orden en el panel de administración" para buscarla — eso implica que la búsqueda ocurre **dentro del listado/grilla** (mismo lugar donde se pagina y filtra por estado), no que el front deba conocer de antemano el ID y navegar directo a `/admin/orders/{id}`. Hoy `GET /admin/orders` solo soporta el filtro `status`; no hay forma de acotar el listado a un ID puntual.

Se confirmó además que el cálculo de paginación con el filtro `status` activo es correcto: en `order_repository.py:82-85` el filtro se aplica **antes** de `query.count()`, así que `total`/`total_pages`/`has_more` ya reflejan el conjunto filtrado. No hay bug ahí — se descarta ese ítem del plan.

## Objetivo

Agregar un filtro opcional por `orderId` a `GET /admin/orders`, simétrico al filtro `status` ya existente, para que el front pueda implementar la búsqueda por ID dentro de la misma grilla paginada.

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| 20 | Listar órdenes del sistema | CA 1 (búsqueda por ID) — completa el gap, los CA 2/3/4 ya estaban cubiertos por Plan 4 |

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `GET /admin/orders` con paginación + filtro `status` | ya existe | `app/api/routers/admin_router.py:25-53` |
| `OrderService.admin_list_orders` | ya existe, solo recibe `status` | `app/services/order_service.py:50-61` |
| `OrderRepository.list_all` | ya existe, solo filtra por `status` | `app/repositories/order_repository.py:76-96` |
| Filtro por `order_id` en listado | falta | mismos 3 archivos arriba |
| Tests de service para `admin_list_orders` | ya existen (status, orden, permisos) | `tests/services/test_order_service.py:146-183` |
| Tests de router para `GET /admin/orders` | ya existen (status, 403) | `tests/api/routers/test_admin_router.py:97-185` |
| Tests de repository dedicados a `list_all` | no existen — convención del equipo es cubrirlo vía tests de service con DB real | `tests/repositories/test_order_repository.py` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Backend necesita cambios o alcanza con que el front navegue directo a `/admin/orders/{id}`? | Se necesita filtro nuevo en `GET /admin/orders` (decisión del usuario) |
| ¿La paginación con `status` tiene un bug? | No — verificado en código, `count()` ya usa la query filtrada |
| ¿Combinar `orderId` y `status` en la misma consulta? | Sí, AND simple — mismo patrón que el filtro `status` existente |
| Nombre del query param | `orderId` (alias), igual convención que `pageSize`/`status` |
| ¿Match exacto o substring? | **Substring** (revisado durante la ejecución, feedback del usuario): el admin no necesita conocer el ID completo para buscar — `orderId` ahora es `str \| None` y matchea por `contains` sobre el ID casteado a texto (`cast(Order._id, String).contains(order_id)`), no por igualdad |

## Checkpoints

---

### CP-1 — Filtro `orderId` en repository + service

**Estado:** completed

**Idea / Por qué**

`list_all` y `admin_list_orders` ya manejan un filtro opcional (`status`) con el mismo patrón de `if x is not None: query = query.filter(...)`. Agregar `order_id` es extender ese mismo patrón, no rediseñar nada. Se cubre con tests de service (con DB real, sin mock de repo) — no se agregan tests de repository dedicados, siguiendo la convención ya usada para `status`.

Revisado durante la ejecución: el filtro es por **substring**, no por igualdad — ver decisión en la tabla de arriba.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service (lógica de negocio)_
- `test_admin_list_orders_filters_by_order_id` — crea 2 órdenes de distintos buyers, llama `admin_list_orders(order_id=str(<id de una>))`, espera `total == 1` y que el resultado sea esa orden.
- `test_admin_list_orders_filters_by_order_id_matches_substring` — crea 10 órdenes (ids 1-10), busca `order_id="0"`, espera que matchee únicamente la orden id=10 (el "0" no está al principio del id, prueba que es `contains` y no `startswith`/igualdad).
- `test_admin_list_orders_filters_by_order_id_returns_empty_when_not_found` — `order_id` inexistente, espera `total == 0` y lista vacía (sin levantar `NotFoundError`: es un filtro de listado, no un get-by-id).

**Implementación**

- `app/repositories/order_repository.py`: agregar parámetro `order_id: str | None` a `list_all`; si no es `None`, `query = query.filter(cast(Order._id, String).contains(order_id))`.
- `app/services/order_service.py`: agregar parámetro `order_id: str | None = None` a `admin_list_orders`; pasarlo a `self._order_repo.list_all(...)`.

**Mensaje del commit (propuesta)**

```
feat(orders): filter admin order listing by orderId
```

---

### CP-2 — Filtro `orderId` en router `GET /admin/orders`

**Estado:** completed

**Idea / Por qué**

Expone el filtro de CP-1 como query param HTTP, simétrico a como `status` ya se expone hoy (`Annotated[..., Query(alias=...)]`). La semántica de substring ya queda probada en los tests de service (CP-1); a nivel router solo se verifica que el query param se enruta correctamente — sin duplicar la prueba de "contains vs igualdad" en esta capa.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Router (HTTP, contrato de API)_
- `test_admin_list_orders_filters_by_order_id` — crea 2 órdenes, `GET /admin/orders?orderId=<id>`, espera 200, body completo con `data` de un solo elemento (ese id) y `pagination.total == 1`.
- `test_admin_list_orders_filters_by_order_id_returns_empty_when_not_found` — `GET /admin/orders?orderId=999999`, espera 200 con `data: []` y `pagination.total == 0` (no 404 — es un listado, no un get-by-id).

**Implementación**

- `app/api/routers/admin_router.py`: agregar `order_id: Annotated[str | None, Query(alias="orderId")] = None` a `admin_list_orders`, pasarlo a `OrderService(...).admin_list_orders(..., order_id=order_id)`.

**Mensaje del commit (propuesta)**

```
feat(orders): expose orderId filter on GET /admin/orders
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- CA 1 de la historia 20 tiene cobertura de test explícita para búsqueda por ID dentro del listado (no solo vía `GET /admin/orders/{id}` directo).
- `make docs` corrido si se tocó el contrato HTTP (nuevo query param).
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- Filtros adicionales (buyer_id, seller_id, rango de fechas, monto) — no pedidos por el front, no forman parte de los CA de la historia 20.
- Ordenamiento configurable (hoy fijo por `created_at DESC`) — no reportado como gap.
- Cambios en `GET /admin/orders/{id}` o `/history` — ya cumplen su CA tal cual están.
- Bug de paginación con `status` — se descarta, no existe (verificado).

## Notas de ejecución

- Plan creado a partir de feedback directo del usuario sobre la épica 20, no de un re-diseño completo: el Plan 4 ya cerró casi toda la historia: este plan solo tapa el gap de búsqueda por ID dentro del listado.
- Revisión durante CP-1: el diseño original (`order_id: int`, igualdad exacta) se descartó a pedido del usuario en favor de un match por substring (`order_id: str`, `contains` sobre el ID casteado a texto). Motivo: el admin no debería necesitar conocer el ID exacto para encontrar una orden en el listado.
- Ambos CPs ejecutados en 2 sub-commits según convención (service+repo, luego router), TDD rojo→verde confirmado por el usuario en cada capa.

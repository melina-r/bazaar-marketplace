---
estado: en_curso
plan: 3
nombre: Vistas de Vendedor
fecha_inicio: 2026-06-01
fecha_cierre:
commits: []
---

# Plan 3 — Vistas de Vendedor

## Progreso

- [x] CP-3.1 — `ProfilesClient` + tests de client
- [x] CP-3.2 — `FulfillmentRepository.list_by_seller_id()` + `FulfillmentService.list_my_sales()` + tests de service
- [x] CP-3.3 — `GET /sales/me` + `buyer_name`/`total_amount` en detalle + tests de router

## Contexto

Planes 0–2 cerrados. El Plan 1 implementó la gestión del fulfillment del vendedor:
- `GET /fulfillments/{id}` → cubre casi todo el CA 2 (falta `total_amount` y `buyer_name`)
- `PUT /fulfillments/{id}/prepare`, `/ship`, `/confirm-delivery` → CA 3 cubierto

Lo que falta para cerrar Historia 16 (3 pts):
- `GET /sales/me` → CA 1 + CA 4
- `buyer_name` + `total_amount` en `GET /fulfillments/{id}` → CA 2 completo

## Objetivo

Implementar `GET /sales/me` (listado paginado de ventas del vendedor con filtro por estado) y completar el detalle con `buyer_name` (vía Profiles service) y `total_amount` (calculado de los ítems del vendedor).

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| 16 | Historial de ventas | CA 1, CA 2 (completo), CA 4 — CA 3 ya estaba en Plan 1 |

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `GET /fulfillments/{id}` | ya existe (sin `buyer_name` ni `total_amount`) | `app/api/routers/fulfillment_router.py` |
| `PUT /fulfillments/{id}/prepare`, `/ship`, `/confirm-delivery` | ya existe | `app/api/routers/fulfillment_router.py` |
| `FulfillmentRepository.list_by_seller_id()` | falta | `app/repositories/fulfillment_repository.py` |
| `FulfillmentService.list_my_sales()` | falta | `app/services/fulfillment_service.py` |
| `ProfilesClient` | falta | `app/clients/profiles_client.py` (nuevo) |
| `UserProfile` (model de client) | falta | `app/clients/models/user_profile.py` (nuevo) |
| `SaleSummaryResponseSchema` + `SalesListResponseSchema` | falta | `app/api/schemas/fulfillment_schemas.py` |
| `GET /sales/me` router | falta | `app/api/routers/sales_router.py` (nuevo) |
| `profiles_service_url` en env | falta | `app/api/config/environment_configuration.py` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| `buyer_name` vía ProfilesClient | Sí. CA 2 lo exige. Se llama en todos los endpoints de fulfillment. `GET /sales/me` NO llama a Profiles (evitar N calls). |
| `total_amount` en schema | Sí. Siempre calculado de los ítems del seller. `get_by_id()` ya eager-load los ítems. |
| `buyer_name: str` nullable | No. Siempre requerido. Todos los endpoints de fulfillment (get + mutaciones) inyectan `ProfilesClientDependency`. |
| Modelo de client | `UserProfile` (no `Buyer`). Tiene `full_name()` que construye el nombre. Schema llama `user_profile.full_name()` al armar la respuesta. |
| Router nuevo | Sí. `sales_router.py` con prefix `/sales`. Coherente con separación `order_router` vs `fulfillment_router`. |

## Checkpoints

---

### CP-3.1 — ProfilesClient (TDD)

**Estado:** completed

**Idea / Por qué**

Necesitamos resolver el nombre del comprador llamando al servicio de Perfiles. Se construye un `ProfilesClient` con `get_user_profile()` que retorna un `UserProfile` con `full_name()`. El schema lo llama solo al armar la respuesta — la capa de cliente no sabe nada de presentación.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Client (`tests/clients/test_profiles_client.py`)_
- `test_get_user_profile_sends_correct_request` — verifica URL + método GET completo en un solo assert de request
- `test_get_user_profile_parses_response` — retorna `UserProfile` con `first_name()`, `last_name()` y `full_name()` correctos
- `test_get_user_profile_raises_not_found_on_404` — `NotFoundError` ante 404
- `test_get_user_profile_raises_service_unavailable_on_connection_error` — `ServiceUnavailableError` ante error de red

**Implementación**

- Modificar: `app/api/config/environment_configuration.py` — agregar `profiles_service_url` y `profiles_service_timeout_seconds`
- Crear: `app/clients/models/user_profile.py` — `UserProfile(_first_name, _last_name)` con accessors y `full_name()`
- Crear: `app/clients/profiles_client.py` — `ProfilesClient.get_user_profile(buyer_id: str) -> UserProfile`; `GET /user-profiles/{buyer_id}`; 404 → `NotFoundError`; conn error → `ServiceUnavailableError`

**Mensaje del commit (propuesta)**

```
feat(orders): add profiles client for buyer name resolution
```

---

### CP-3.2 — Repo + Service `list_my_sales` (TDD)

**Estado:** completed

**Idea / Por qué**

Agregar la query de fulfillments por seller al repositorio y el método de servicio que la envuelve. Patrón idéntico a `list_by_buyer` / `list_my_orders`.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service (nuevos tests en `tests/services/test_fulfillment_service.py`)_
- `test_list_my_sales_returns_only_seller_fulfillments` — dos sellers; solo retorna los del seller correcto
- `test_list_my_sales_orders_by_created_at_desc` — tres ventas; orden descendente
- `test_list_my_sales_filters_by_status` — CONFIRMED + PREPARING; filtrar por CONFIRMED
- `test_list_my_sales_returns_correct_total` — total refleja count antes de limit/offset
- `test_list_my_sales_returns_empty_when_no_sales` — seller sin ventas → `([], 0)`

**Implementación**

- Modificar: `app/repositories/fulfillment_repository.py` — `list_by_seller_id(seller_id, status, limit, offset) -> tuple[list[Fulfillment], int]`; eager load `_order → _items` y `_status_history`; order by `_created_at.desc()`
- Modificar: `app/services/fulfillment_service.py` — `list_my_sales(seller_id, status, page, page_size)` en sección `QUERYING`

**Mensaje del commit (propuesta)**

```
feat(orders): add list_by_seller_id to fulfillment repo and list_my_sales to service
```

---

### CP-3.3 — Schema + Router `GET /sales/me` + detalle completo (TDD)

**Estado:** completed

**Idea / Por qué**

Exponer `GET /sales/me` y completar CA 2 en el detalle. El `ProfilesAPIResponseBuilder` se agrega como ambient mock en conftest y en el setup de `TestFulfillmentRouter`.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Router — nuevos (`tests/api/routers/test_sales_router.py`)_
- `test_list_my_sales_returns_paged_list_ordered_by_date_desc` — body completo con paginación (CA 1)
- `test_list_my_sales_filters_by_status` — `?status=CONFIRMED` filtra correctamente (CA 4)
- `test_list_my_sales_returns_empty_list_when_no_sales` — vacío con metadata de paginación
- `test_list_my_sales_second_page` — page=2 retorna el chunk correcto

_Capa Router — actualizar `tests/api/routers/test_fulfillment_router.py`_
- Agregar `profiles_api: ProfilesAPIResponseBuilder` al setup
- Todos los asserts de body completo incluyen `buyerName` y `totalAmount`

**Implementación**

- Crear: `app/api/dependencies/profiles_client.py` — `ProfilesClientDependency`
- Modificar: `app/api/schemas/fulfillment_schemas.py` — agregar `SaleSummaryResponseSchema`, `SalesListResponseSchema`; modificar `FulfillmentDetailResponseSchema` (`buyer_name: str`, `total_amount: Decimal`, `from_model(fulfillment, user_profile)`)
- Modificar: `app/api/routers/fulfillment_router.py` — todos los endpoints inyectan `ProfilesClientDependency` y pasan `user_profile` a `from_model()`
- Crear: `app/api/routers/sales_router.py` — `prefix="/sales"`, `GET /me` con paginación y filtro `status: FulfillmentStatus | None`
- Modificar: `app/api/routers/routes.py` — registrar `sales_router`
- Crear: `tests/test_resources/response_builders/profiles_api.py` — `ProfilesAPIResponseBuilder` (ambient)
- Modificar: `tests/conftest.py` — registrar fixture `profiles_api` (ambient, igual que `cart_api`, `products_api`, `payments_api`)

**Mensaje del commit (propuesta)**

```
feat(orders): historia 16 - GET /sales/me y detalle de venta completo
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- Los CA 1, 2, 3, 4 de Historia 16 tienen al menos un test automático cada uno.
- `docs/orders_roadmap.md` marca el Plan 3 como completado.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Threshold de coverage del plan

- Threshold mínimo al arrancar el plan: **65%**.
- Threshold mínimo al cerrar el plan: **70%** (subir en el `Makefile` durante CP-3.3).
- Trayectoria: P0 → 50% / P1 → 60% / P2 → 65% / P3 → 70%.

## Fuera de alcance del plan

- `GET /sales/me` no retorna `buyer_name` por ítem (N calls a Profiles sería costoso).
- Historias optativas (34–37).
- TTL job de órdenes PENDING (ADR-004).

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 3.1 | feat | `feat(orders): add profiles client for buyer name resolution` | — |
| 3.2 | feat | `feat(orders): add list_by_seller_id to fulfillment repo and list_my_sales to service` | — |
| 3.3 | feat | `feat(orders): historia 16 - GET /sales/me y detalle de venta completo` | — |

## Notas de ejecución

- **Verificar match= en todos los pytest.raises del plan**: todo `pytest.raises(XError)` debe incluir `match="..."` con el mensaje esperado. Aplica a todos los tests de error de CP-3.1 (client), CP-3.2 (service) y CP-3.3 (router). Revisar antes de cerrar cada CP que ningún `pytest.raises` quede sin `match`.
- **Deuda de formato en tests de client existentes**: `test_cart_client.py`, `test_payments_client.py` y `test_checkout_service.py` usan `# ====================== ... ======================` sin `#` al final. El formato correcto es `# ====================== ... ====================== #` (22 `=` a cada lado, siempre con `#`). Corregir en el sweep de cleanup final.
- **Sweep de calidad de tests al cerrar el plan**: aplicar las 4 prácticas a todos los tests escritos en este plan y a los de planes anteriores que las incumplan: (1) helpers o accessors para strings repetidos en lugar de literales hardcodeados; (2) variables de resultado con nombres semánticos (`sales, total` en lugar de `result`); (3) assertions que verifiquen campos del objeto devuelto, no solo identidad; (4) blank line antes y después de la llamada bajo prueba en tests de service y client.

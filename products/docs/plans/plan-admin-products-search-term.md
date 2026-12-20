---
estado: cerrado
nombre: admin-products-search-term
fecha_inicio: 2026-06-20
fecha_cierre: 2026-06-20
commits: [fd6842d, ec47401]
---

# Plan — admin-products-search-term

## Progreso

- [x] CP-1 — Filtro por título en repositorio + service (`get_products` / `admin_get_products`)
- [x] CP-2 — Query param `query` en `GET /admin/products`

## Contexto

El admin necesita acotar el listado de `/admin/products` por texto para no scrollear todo el catálogo a mano. Se evaluó también filtrar por seller, pero la exploración confirmó que el servicio de Productos **no tiene el nombre del seller en ningún lado** — solo guarda `seller_id` (el `profile_id` opaco del Gateway), y `AdminProductResponseSchema` hoy solo devuelve ese id al front de admin (que tampoco lo muestra). Resolver nombre→seller_id implicaría activar una capa Client HTTP hacia el servicio de Usuarios, algo que este repo documenta explícitamente como fuera de alcance actual (`no hay capa Client todavía`, ver sección Testing de `CLAUDE.md`). Se decide no implementar ese cruce ahora.

## Objetivo

Agregar un query param `query` a `GET /admin/products` que filtre por título de producto (case-insensitive, match parcial). El nombre del param es genérico (no `title`, ni `searchTerm` como en `/catalog`) para poder extenderlo a futuro sin romper el contrato, aunque por ahora solo compara contra título. Se eligió `query` en vez de reusar `searchTerm` (el nombre que usa `/catalog`) a pedido explícito del usuario, para este endpoint admin específicamente — `/catalog` no se toca.

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| — | "Listar y moderar productos" (admin) | Mejora de usabilidad sobre CA 1 (Listado de productos); no hay CA explícito de búsqueda en el enunciado para esta historia — es un pedido directo del usuario, no derivado del enunciado. |

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Endpoint admin listado | ya existe, sin filtros de texto | `app/api/routers/admin_router.py:73-99` (`get_all_products`) |
| Service admin listado | ya existe, sin filtros de texto | `app/services/product_service.py:112-120` (`admin_get_products`) |
| Repository admin listado | ya existe, sin filtros | `app/repositories/product_repository.py:113-119` (`get_products`) |
| Patrón de búsqueda por texto (catálogo) | ya existe, reusable como referencia | `app/repositories/product_repository.py:181-186` (`_search_term_filter`, título+descripción con `ilike`) |
| Patrón de query param de búsqueda | ya existe, reusable como referencia | `app/api/routers/catalog_router.py:25-28` (`search_term`, alias `searchTerm`, `min_length=1, max_length=120`) |
| Nombre de seller en este servicio | no existe | confirmado: solo `Product._seller_id` (string opaco); sin tabla de perfiles, sin cliente HTTP activo (`httpx` comentado en `requirements.txt`); `AdminProductResponseSchema` solo expone `seller_id` |
| Tests de `get_all_products` (router) | ya existen, extender al lado | `tests/api/routers/test_admin_router.py:635-729` |
| Tests de `admin_get_products` (service) | ya existen, extender al lado | `tests/services/test_product_service.py:839-918` |
| Tests dedicados de repositorio para `get_products` | no existen | este método se prueba indirectamente vía Service, igual que el resto de los métodos no-modelo del repositorio (`tests/repositories/model/` solo cubre el modelo `Product`) |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Un param combinado o dos separados (nombre / seller)? | Un solo param combinado, pensado para extenderse a futuro. |
| ¿Filtrar por seller ahora? | No. Solo `seller_id` opaco disponible, sin nombre resoluble sin agregar una capa Client nueva — fuera de alcance. |
| ¿Alcance de la búsqueda de texto? | Solo título del producto (no descripción, a diferencia de `_search_term_filter` del catálogo). |
| ¿Tipo de match? | `ILIKE %term%`, case-insensitive parcial, igual que catálogo. |
| ¿Cómo se llama el param (HTTP y variables Python)? | `query`, no `searchTerm`/`search_term` (ese nombre queda reservado para `/catalog`, que no se toca). Alcance completo: alias HTTP `?query=` y variables internas en router/service/repository. En `product_repository.py` la variable local `Query[Product]` de SQLAlchemy se renombró a `products_query` para evitar colisión con el parámetro `query: str \| None`. |

---

### CP-1 — Filtro por título en repositorio + service

**Estado:** completed

**Idea / Por qué**

`get_products` (repositorio) no tiene tests dedicados en este repo — se cubre indirectamente vía Service, como el resto de los métodos no-modelo del repositorio. Por eso va en el mismo commit que el cambio de Service que sí tiene tests propios: separar el repositorio en su propio CP dejaría un commit sin ningún test que lo respalde, violando TDD.

**Tests a escribir**

_Capa Service (`tests/services/test_product_service.py`)_
- `test_admin_get_products_with_query_matching_title` — crea 2 productos con títulos distintos, filtra por un fragmento que matchea solo uno, espera solo ese producto y `total == 1`. *(ya escrito)*
- `test_admin_get_products_with_query_matching_no_products` — filtra por un término que no matchea nada, espera lista vacía y `total == 0`. *(ya escrito)*

**Implementación**

- Archivo a modificar: `app/repositories/product_repository.py`
  - `get_products(self, user, page, page_size, query: str | None = None)`: si `query`, aplicar `products_query.filter(self._title_filter(query))` antes de contar/paginar. La variable local `Query[Product]` de SQLAlchemy se renombra de `query` a `products_query` para no colisionar con el parámetro.
  - Nuevo helper privado junto a `get_products` (sección `QUERYING - PRODUCTS`, línea ~86): `_title_filter(self, query: str) -> ColumnElement[bool]: return Product._title.ilike(f"%{query}%")`. No reusar `_search_term_filter` del catálogo porque ese combina título+descripción y es conceptualmente del catálogo público.
- Archivo a modificar: `app/services/product_service.py`
  - `admin_get_products(self, user, page, page_size, query: str | None = None)`: pasar `query` al repositorio.

**Mensaje del commit (propuesta)**

```
feat(products): support query filter in admin_get_products
```

---

### CP-2 — Query param `query` en `GET /admin/products`

**Estado:** completed

**Idea / Por qué**

Cerrar el contrato HTTP. Mismo mecanismo (`fastapi.Query`) que ya usa `/catalog` para `searchTerm`, pero con alias `query` para este endpoint.

**Tests a escribir**

_Capa Router (`tests/api/routers/test_admin_router.py`)_
- `test_admin_get_all_products_with_query_matching_title` — `GET /admin/products?query=...` devuelve solo el producto cuyo título matchea. *(ya escrito)*
- `test_admin_get_all_products_with_query_matching_no_products` — sin matches, `data: []`, `total: 0`. *(ya escrito)*
- `test_admin_get_all_products_with_query_and_pagination` — combinado con `page`/`pageSize`. *(ya escrito)*

**Implementación**

- Archivo a modificar: `app/api/routers/admin_router.py`
  - `get_all_products`: agregar `query: Annotated[str | None, Query(min_length=1, max_length=120)] = None` y pasarlo a `ProductService(db_session).admin_get_products(user, page, page_size, query=query)`.
- Correr `make docs` para regenerar `docs/openapi.json` (se modifica un endpoint).

**Mensaje del commit (propuesta)**

```
feat(products): add query param to admin products endpoint
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- `docs/openapi.json` regenerado (`make docs`) porque se tocó un endpoint.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- Filtrar por nombre/seller (requiere resolver `seller_id` → nombre vía otro microservicio; no hay capa Client en este repo todavía).
- Búsqueda en descripción del producto (a diferencia del catálogo público).
- Cualquier cambio a `AdminProductResponseSchema`.

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 1 | feat | `feat(products): support query filter in admin_get_products` | `fd6842d` |
| 2 | feat | `feat(products): add query param to admin products endpoint` | `ec47401` |

## Notas de ejecución

- Los tests de Service y de Router ya se escribieron en esta sesión (antes de que se documentara este workflow de planes), en el mismo cambio sin commitear. Al ejecutar: confirmar rojo con `make test-only ARGS="tests/services/test_product_service.py tests/api/routers/test_admin_router.py -k query"`, implementar CP-1 (repo+service) y commitear, después implementar CP-2 (router) y commitear.
- El param se llamó inicialmente `searchTerm`/`search_term` (copiando el patrón de `/catalog`) y se renombró a `query` a pedido del usuario, en todo el stack (HTTP alias + variables Python). Esto obligó a renombrar también la variable local `Query[Product]` de SQLAlchemy en `product_repository.py` (`query` → `products_query`) para evitar la colisión de nombres con el nuevo parámetro.
- Se cierra el plan antes de abrir la PR (el usuario la arma manualmente). El ítem de DoD "CI verde en la PR" queda pendiente de verificación en la PR misma; `make test` y `make check` ya corrieron en verde localmente sobre ambos commits.
- El commit `1df797d` (`chore: add test-only make target...`) quedó en la misma branch pero fuera del alcance de este plan — fue un pedido aparte del usuario, no uno de los CPs.

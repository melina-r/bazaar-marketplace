# CLAUDE.md — Servicio de Órdenes (Bazaar)

> Contexto y convenciones del servicio de Órdenes. Pensado para que cualquier sesión nueva de Claude (o integrante humano) arranque con la información mínima sin tener que escarbar el repo. Mantener corto: lo que viva acá tiene que ser **no derivable** leyendo `docs/` o el código.

## Idioma y estilo de trabajo

- **Español por default** en conversación y documentación (`docs/`, `CLAUDE.md`) y nombres de dominio en schemas/responses (ej. `shippingAddress`).
- **Inglés obligatorio en commits**: el subject y el body del commit van siempre en inglés. Excepción: referencias explícitas al enunciado (ej. `historia 16`) pueden ir en español si es necesario para trazabilidad, pero el verbo imperativo y la descripción siempre en inglés.
- **Inglés obligatorio** en el código Python: nombres de clases, módulos, métodos, variables, excepciones, fixtures de pytest, y nombres de archivos `.py`. Esto aplica sin excepción — `CartClient` no `CarritoClient`, `ServiceUnavailableError` no `ErrorServicio`, `mock_cart_get` no `mock_carrito_get`.
- **Naming estilo Smalltalk (ba-st)**: los nombres de funciones y métodos deben ser explícitos sobre qué hacen y sobre qué operan, sin abreviar. Si el complemento agrega claridad, incluirlo: `create_checkout_session` no `create_session`; `lock_stock_for_order` no `lock_stock`; `get_orders_for_buyer` no `get_orders`. Ante dudas, agregar el complemento (`_for_order`, `_for_buyer`, `_by_id`). Ver `block_user_products` / `activate_user_products` como referencia del estilo.
- Workflow **TDD estricto**: los tests se escriben **antes** del código de producción. Al terminar de escribir los tests el agente se detiene y le indica al usuario que los corra (`make test-only ARGS="..."`). Solo cuando el usuario confirma que fallan (rojo esperado) el agente avanza a escribir el código mínimo para hacerlos pasar. El ciclo rojo→verde es explícito y trazable.
- **Iterativo, no decidido**: planes y artefactos arquitectónicos son borradores discutibles. Antes de modificar `docs/`, ADRs u otros artefactos importantes, validar con el usuario.
- Presentar **opciones con tradeoffs** cuando haya decisión de diseño, no una sola respuesta cerrada.

## Qué es este repo

- Microservicio **Órdenes** del marketplace Bazaar (TP de ISW2 — 2026 C1, equipo de 5 integrantes).
- **Clonado del servicio Profiles**. Por decisión deliberada el código de Profiles convive temporalmente como referencia hasta que se haga un sweep final (ver convención de archivos más abajo).
- Stack: Python 3.12, FastAPI, SQLAlchemy, Alembic, Postgres, pytest, Ruff, Mypy.

## Documentos clave (leer primero)

- [docs/orders_roadmap.md](docs/orders_roadmap.md) — qué construir y en qué orden (6 planes).
- [docs/orders_architecture_design.md](docs/orders_architecture_design.md) — qué hace el servicio y cómo (responsabilidades, modelo de dominio, máquinas de estado, contratos).
- [docs/adr/](docs/adr/) — ADRs formales (multi-vendor, stock con rollback, saga idempotente del checkout, TTL).
- [docs/plans/](docs/plans/) — planes de implementación detallados. `_template.md` es la base para nuevos planes; los planes cerrados quedan como referencia histórica con `estado: cerrado` en el frontmatter.
- [docs/enunciado.md](docs/enunciado.md) — enunciado del TP.

**Estrategia de lectura**: al arrancar una sesión leer siempre el plan vigente y `CLAUDE.md`. Leer `orders_architecture_design.md` solo si el CP toca contratos o modelo de dominio. Los archivos de código (`models/`, `services/`, `tests/`) se leen **on-demand** a medida que cada sub-CP los necesite, no todos de entrada. Profundizar en un archivo de referencia (ej. `test_user_profile_service.py`) solo cuando se está escribiendo su equivalente de Órdenes.

## Comandos del día a día

> **Quién corre qué**: `make test` y `make check` **los corre el usuario**, no el agente — son lentos y consumen créditos sin valor. El agente edita archivos y le indica al usuario cuándo correr cada cosa.

- `make test` — pytest con `--exitfirst` y cobertura mínima **50%** (bajada temporalmente desde 70% mientras el código de Profiles vive sin tests activos; subir a 70% conforme aterrice código de Órdenes).
- `make test-only ARGS="..."` — subset de tests sin gate de cobertura (ej. `make test-only ARGS="tests/api -k health"`).
- `make check` — Ruff format + Ruff lint + Mypy.
- `make run-dev` — uvicorn con hot reload en `:8080`.
- `make db-migration m="..."` / `make db-upgrade` / `make db-rollback`.
- `make docs` — regenera `docs/openapi.json` (correr antes de commit si se tocaron endpoints).
- Tests E2E: `cd integration-tests && make test`.

## Commits

> **Quién commitea**: los commits **los aplica el usuario**, no el agente. El agente prepara el mensaje completo (subject + body) y se lo pasa al usuario en chat para que lo aplique.

- **Conventional commits**, validados por `commitlint` (hook `commit-msg`).
- Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `revert`, `perf`, `ci`, `build`.
- **Mensajes breves**:
  - Subject ≤ 72 chars (el límite duro de `commitlint` es 100; apuntar a 72 para legibilidad en `git log --oneline`).
  - Imperativo presente: `add`, `fix`, `expose`, `close`, no `added` / `closing` / etc.
  - Sin punto final.
  - Body opcional, máximo 3 bullets cortos. Si el cambio se explica solo en el subject, no hay body.
  - Footer raro de usar; omitir salvo `BREAKING CHANGE:` cuando aplique.
- Cada PR debe **dejar CI verde y ser autocontenido**. Referenciar la historia del enunciado cuando aplica (ej. `feat(orders): historia 13 - historial de compras`).
- No mezclar features no relacionadas en un mismo commit/PR (RNF de atomicidad del enunciado).
- Pre-commit hooks ya están instalados; **no usar `--no-verify`** para saltearlos.

## Workflow de planes

Todo plan del roadmap (y cualquier trabajo de tamaño no trivial) arranca con un archivo en `docs/plans/plan-<N>-<slug>.md`, basado en [docs/plans/_template.md](docs/plans/_template.md). Los planes ya cerrados quedan en el repo como referencia histórica.

**Flujo estándar:**

1. **Phase 1 — Exploración**: revisar el repo. *Siempre `git status` y `git diff` primero* — el working tree puede traer cambios uncommitted del usuario que entran como scope del plan.
2. **Phase 2 — Diseño**: redactar el plan con checkpoints. Cada CP = 1 commit, con tests listados **por capa** (ver sección Testing más abajo). Reservar tests solo para flujos / funcionalidades; no testear objetos intermedios (su cobertura llega cuando un router/service los consume).
3. **Phase 3 — Iteración con el usuario**: presentar el plan, marcar lo opinable, **iterar antes de ejecutar**. Iterar el plan ahorra commits sin valor — un plan que arranca con 8 CPs suele cerrar en 2-4 después de podar.
4. **Phase 4 — Ejecución**: avanzar CP por CP. Mantener **el estado en sincro en dos lugares del archivo del plan**: la lista de Progreso (`[ ]` → `[x]`) y la línea `**Estado:**` dentro de cada CP (`pending` → `in_progress` → `completed`). Esto permite que cualquier agente o integrante nuevo vea el estado actual abriendo solo el plan. Al editar una dependency compartida (ej. una `*Dependency` que consumen routers existentes), **correr el suite completo antes de skipear cualquier test** — la rotura puede ser estructural (colisión de nombres, signatures) y no de dominio.

   **Granularidad de commits dentro de un CP**: si un CP toca más de una capa (ej. service + router), dividirlo en sub-commits por capa y detenerse entre cada uno. Orden canónico: repositorio → service (con tests) → schemas → router (con tests). Nunca mezclar tests de service y tests de router en el mismo commit. Cada sub-commit deja CI verde.
5. **Phase 5 — Revisión de decisiones**: durante la ejecución pueden aparecer revisiones a decisiones de memory (D1..Dn). Cuando pasa, dejar nota explícita en el archivo de memory: `## DX — <título> (fecha original, revisado durante Plan N)`.
6. **Phase 6 — Cierre**: actualizar el frontmatter del plan (`estado: cerrado`, `fecha_cierre`, lista de hashes), confirmar que todos los CPs están `[x]`, actualizar el roadmap marcando el plan como completado, y **distribuir lecciones**.

**Lecciones aprendidas** no van a un archivo histórico. Después de cada plan, cada aprendizaje se traduce en una **regla viva** en el documento correspondiente:
- Convenciones de código / workflow del agente → este archivo (`CLAUDE.md`).
- Setup, comandos, instalación → `README.md`.
- Si las reglas crecen mucho, separar a `docs/project-rules.md` (todavía no existe).

## Testing — capas y convenciones

**Filosofía:** los tests cubren **flujos y funcionalidades**, no objetos pequeños intermedios. Si un objeto (ej. una FastAPI dependency, un schema, una validación trivial) no tiene comportamiento que sea derivable de su API pública, no merece test aislado — su cobertura llega cuando un router o service que lo consume tenga sus tests.

**Principio de aislamiento por capa**: cada suite de tests solo interactúa con **su propia capa**. Los tests de router solo hablan con `api_client` (nunca acceden a repositorios ni services directamente). Los tests de service solo llaman al service (nunca al repo directamente). Los tests de repositorio solo llaman al repo. Esto hace los tests resistentes a cambios de implementación — si cambia cómo se persiste un modelo, los tests de router no se rompen porque no saben que existe un repo.

**Consecuencia práctica**: en los tests de router, el setup de datos se hace mediante llamadas HTTP a otros endpoints (ej. crear una orden vía `POST /orders/checkout`, luego testear `GET /orders/{id}`). En los tests de service, el setup se hace llamando a métodos del propio service (ej. `service.create_order(...)`).

**Setup de estado previo en tests de service**: para simular una orden que ya existía antes del escenario (ej. resume de checkout), se llama al service con mocks que inducen el estado — típicamente un primer intento que falla en algún servicio externo. Nunca usar `repo.save()` para crear estado previo en un test de service: ese estado puede ser inalcanzable desde el flujo real y estaría testeando algo que nunca pasa en producción. Si no hay forma de alcanzar el estado llamando al service con alguna combinación de éxitos/fallas en servicios externos, es una señal de que el diseño del flujo o del estado está mal.

**Capas y qué mockea cada una:**

| Capa | Qué prueba | Setup de datos | Qué mockea | Qué pega real |
|---|---|---|---|---|
| **Router** (`tests/api/routers/`) | Contrato HTTP: status, body, headers de respuesta, validaciones de input. | Llamadas a `api_client` (HTTP). Excepción temporal: repo directo cuando no existe endpoint de creación. | Si el endpoint llama servicios externos (Productos, Pagos, Carrito), `pytest_httpx` mockea la HTTP call. | DB de prueba (Postgres real vía `engine_test`). |
| **Service** (`tests/services/`) | Lógica de negocio: orquestación, máquina de estados, reglas de dominio, manejo de errores. | Llamadas al propio service. Excepción temporal: repo directo cuando no existe método de creación en el service. | Solo clients HTTP externos, con `pytest_httpx` o stub. **El repositorio no se mockea.** | DB de prueba. |
| **Repository** (`tests/repositories/`) | Queries, side effects en DB, integridad referencial. | Llamadas al propio repo. | Nada de Python — la DB sí pero real (de prueba). | DB de prueba. |
| **Model** (`tests/services/models/`) | Constructor inválido, transiciones de estado prohibidas, invariantes del dominio. Solo cuando hay lógica no trivial. | Objetos en memoria. | Nada. | Nada — pura unidad. |
| **Client** (`tests/clients/`) | Request HTTP enviada (URL, headers, body), parseo de respuesta, manejo de errores de red. | N/A. | El servicio externo vía `pytest_httpx`. | Nada. |

**Integración con servicios externos via HTTP:**

- Los tests que ejercitan código que llama a un servicio externo via HTTP **siempre** mockean con `pytest_httpx`. Nunca `MagicMock` del client ni servidores reales. Aplica a capa Client, Service y Router.
- **Tests de Client verifican el contrato HTTP completo**: un test verifica el request completo enviado (URL, método, headers y body como dict exacto en una sola aserción — no dividir en un test por campo); otro verifica el response parseado completo (todos los campos del objeto retornado). Ver `TestCartClient`, `TestProductsStockClient`, `TestPaymentsClient` como referencia.
- **Response builders en `tests/test_resources/response_builders/`**: cada servicio externo tiene una clase builder (`CartAPIResponseBuilder`, `ProductsStockAPIResponseBuilder`, `PaymentsAPIResponseBuilder`) que encapsula URL y construcción de respuesta. Hay dos patrones según el rol del mock:
  - **Ambient (input al sistema)**: registrado en `setup` via `httpx_mock.add_callback(..., is_reusable=True, is_optional=True)`. El test llama `configure()` solo cuando necesita datos o errores distintos al default. Aplica cuando el happy-path es siempre el mismo y la verificación de que fue llamado no es el objetivo del test (ej. cart GET, stock lock, payments session).
  - **Explícito (side-effect a verificar)**: registrado con `httpx_mock.add_response(...)` por llamada de test. Si el mock no se consume, pytest_httpx falla — esa es la aserción. Aplica cuando el test necesita probar que nuestro sistema disparó el side-effect (ej. stock release, cart clear). Los builders de estos mocks aportan URL y response building vía el mismo objeto; la fixture sigue usando `add_response` para preservar la semántica de verificación.
  - Los tests de Client usan `httpx_mock` directo (están testeando que el request HTTP se construye correctamente).
  - `mock_stock_release` y `mock_cart_clear` en `conftest.py` son el patrón de referencia para mocks de verificación que reutilizan un builder.
- **Tests de error van más allá del happy path**: los tests de Client y Router deben cubrir status 4xx/5xx y connection errors, no solo el error principal. Para endpoints que orquestan varios servicios externos, incluir casos que verifiquen qué pasa cuando cada uno falla.
- **Verificar comportamiento de rollback/no-rollback**: si un escenario de error debería disparar una compensación (ej. release stock al recibir REJECTED), el test verifica que el mock del request de compensación fue llamado. Si el diseño dice que NO hay compensación inmediata (ej. falla de red durante checkout — saga retiene estado per ADR-003), el test verifica que el mock de compensación NO fue llamado.

**Convenciones generales:**

- Cada CP del plan lista los tests **por capa** (omitiendo las capas que no toca).
- Los tests rotos del dominio Profiles **no se arreglan**, se skipean con `@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")` a nivel de clase. Si Mypy protesta, agregar `# type: ignore[call-arg]` puntual.
- Threshold de coverage **mínimo 50% durante el Plan 0**. Plan de subida: cada plan define su umbral. Objetivo final: 70% (lo que pide el enunciado).
- Tests de objetos / dependencies aisladas: **no se escriben**. Cobertura llega via routers/services que las consumen.

**Estilo de los archivos de test** (referencia canónica: [tests/services/test_order_service.py](tests/services/test_order_service.py)):

- **Una clase `TestX` por archivo**, con secciones marcadas por comentarios con formato único: `# ====================== NOMBRE ====================== #` — exactamente 22 `=` a cada lado, siempre con `#` al final. Aplica a todas las capas (client, service, router, repository, model) sin excepción. Deuda técnica: `test_cart_client.py`, `test_payments_client.py` y `test_checkout_service.py` faltan el `#` final — corregir en el sweep de cleanup final.
- **Setup vía fixture `setup` autouse dentro de la clase** que setea `self._db_session` (y el service/repo bajo prueba). No fixtures sueltos a nivel módulo. **Excepción: capa Model** — los tests de transiciones y dominio son pura unidad sin DB; los objetos se crean en memoria sin `db_session`. Si un método accede a una relación (ej. `confirm_delivery` lee `self._order`), se setea explícitamente: `f._order = order`.
- **Los datos del escenario los arma la propia clase de test con métodos helper `_xxx()`** (ej. `_seller()`, `_confirmed_order()`, `_fulfillment_in(status)`) — son los "mensajes" que la clase entiende para construir el caso. **No usar factories externas** (`tests/factories/` no existe por decisión).
- **Fixtures de pytest sueltos: solo cuando son necesarios**, típicamente para mockear respuestas de servicios externos (`pytest_httpx`). Para todo lo demás, helpers de la clase.
- **Testear el mensaje del error, no solo el tipo**: `pytest.raises(DomainError, match="Cannot advance to SHIPPED from CONFIRMED")`. Requiere que la excepción haga `super().__init__(detail)` (ya corregido en todas las de `app/exceptions/`).
- **Tests de router — cuatro afirmaciones por response y espaciado obligatorio**: aplica a **todos** los routers sin excepción. Formato canónico:
  ```python
  # --- setup (mocks, helpers de creación de estado) ---

  response = self._client.post(...)   # ← línea en blanco antes y después

  assert response.url == f"{APPLICATION_URL}/..."
  assert response.status_code == status.HTTP_200_OK           # siempre explícito
  assert response.headers["Content-Type"] == "application/json"   # o "application/problem+json"
  assert response.json() == {                                  # body COMPLETO — no campos sueltos
      "field": known_value,
      "dynamicField": response.json()["dynamicField"],         # wildcard para ids/timestamps
  }
  assert response.json()["dynamicField"] is not None          # verificación del wildcard
  ```
  El body de error siempre tiene la forma `{"type": "about:blank", "title": ..., "status": ..., "detail": ..., "instance": ...}`. `APPLICATION_URL` se importa de `tests.conftest`. Usar `from fastapi import status` para los status codes en lugar de enteros. El body completo garantiza que no haya campos extra inesperados en la respuesta.
- **Tests de router — no crear tests de repositorio separados** si los tests de service ya cubren esos casos (se estaría testeando dos veces lo mismo con la misma DB real). Crear tests de repo solo cuando el user lo pida explícitamente para casos muy edge.
- **Sin strings mágicos en los tests — usar helpers o accessors de la suite**: los IDs, nombres y valores que se repiten en más de un lugar del test deben vivir en un método helper de la clase (`_seller_id() -> str`, `_buyer_id() -> str`). Nunca repetir `"seller_001"` hardcodeado en múltiples líneas. Estos helpers son candidatos a extraerse a una clase de test resources en el futuro.
- **Variables de resultado con nombres semánticos**: el valor de retorno de la llamada bajo prueba nunca se nombra `result`. Usar nombres que expresen contenido: `sales, total = ...`, `returned_order = ...`, `found_fulfillment = ...`. Si es una lista, el plural ya documenta qué hay adentro.
- **Assertions ricas sobre el objeto devuelto**: no assertar solo identidad (`id()`). Verificar también los campos que el test protege: `seller_id()`, `status()`, u otro campo relevante al escenario. Si sabemos exactamente qué hay en el resultado, los asserts deben decirlo.
- **Blank line entre setup, llamada y assertions en tests de service/client**: igual que en router tests — separar visualmente los tres bloques con una línea en blanco antes y después de la llamada bajo prueba.

## Convenciones no derivables del código

Estas son las que más fácil se olvidan al codear y que vienen de decisiones del equipo (D1..D11 en memory):

- **Paths sin prefijo `/api/v1/`**. El versionado lo hace el Gateway. En el código se monta `/orders/...`, `/fulfillments/...`, etc.
- **`/me` solo para listados** del usuario actual (`GET /orders/me`, `GET /sales/me`). Acciones y lecturas por id van por el path del recurso (`PUT /fulfillments/{id}/confirm-delivery`), **sin `/me`**.
- **`buyer_id` / `seller_id` = `profile_id`** del servicio de Perfiles, **no** Firebase UID. El Gateway propaga tres headers ya validados: `X-User-ID` (Firebase UID), `X-User-Profile-ID` (profile_id) y `X-User-Role`. Acceder vía `UserDependency` que los wrappea en un `User(user_id, profile_id, role)` con `is_admin()`.
- **Stock**: decremento duro en Productos + rollback explícito desde Órdenes. El contrato con Productos debe ser **idempotente por `order_id`** (lock/release pueden recibirse N veces y dar el mismo efecto).
- **Checkout idempotente** vía saga simplificada. La orden se crea en estado `PENDING` y se commitea **antes** de cualquier llamada externa (lock, payments). Productos y Pagos son idempotentes por `order_id`, por lo que reintentos del mismo buyer siempre retoman la misma orden sin efectos duplicados. La API pública solo conoce `PENDING / CONFIRMED / REJECTED / PREPARING / SHIPPED / DELIVERED / CANCELLED / REFUND_*`.
- **Servicio-a-servicio no pasa por el Gateway** (callback de Pagos, llamadas a Productos / Carrito / Pagos). **No hay auth a nivel código**: la restricción de quién puede invocar `/internal/*` vive en la capa de red/IAM de Google Cloud Run. En desarrollo local los endpoints internos quedan accesibles sin token — no exponerlos al exterior.
- **Historial de transiciones**: dos tablas append-only separadas, `OrderStatusHistory` y `FulfillmentStatusHistory`. Cada transición se persiste con `actor_type` y `actor_id` (profile_id). Sin `reason` ni `metadata` JSONB — decidido en sesión 2026-05-30 (sin CA en el enunciado).
- **PKs secuenciales**: los modelos del dominio Órdenes usan `IntPK` (autoincrement integer), igual que Profiles. No usar UUID — la seguridad contra enumeración la garantizan el Gateway (JWT) y las restricciones de autorización en cada endpoint.
- **Paginación**: query params `page: Annotated[int, Query(ge=1)] = 1` y `page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20`. Response con `PaginationResponseSchema` de [app/api/schemas/pagination_response_schemas.py](app/api/schemas/pagination_response_schemas.py) (`page`, `page_size`, `total`, `total_pages`, `has_more`). El campo contenedor se llama `data`. El service acepta `page`/`page_size` y convierte a `limit`/`offset` para el repo (`limit=page_size`, `offset=(page-1)*page_size`).
- **Política de excepciones**: agregar clases de excepción nuevas solo cuando el HTTP status code necesario no está cubierto por las existentes, o cuando el error necesita datos estructurados que `detail: str` no alcanza. Reusar las existentes en los demás casos (ej. stock insuficiente → `ConflictError` → 409). Nombres siempre en inglés.
- **Alineamiento service/router**: los métodos de service que responden a un endpoint HTTP específico deben reflejar el nombre del endpoint. Si el endpoint es `POST .../payment-callback`, el método es `handle_payment_callback`, no `handle_payment_event`. Facilita la trazabilidad entre capa de red y lógica de negocio.
- **Naming de endpoints**: acordar nombres con el equipo antes de implementar, especialmente en endpoints de integración service-to-service. Usar kebab-case semánticamente preciso: `payment-callback` (no `payment-events` para un callback específico).

## Convención de archivos del dominio

- **Código nuevo de Órdenes**: archivos nuevos. **No editar** `user_profile_*`, `products_client.py`, `google_id_token_provider.py` (son del dominio Profiles y quedan como referencia hasta el cleanup final — que puede no ser un borrado total, ver pendientes).
- **Reutilizable de Profiles** (neutral al dominio): healthchecks, exception handlers, logger, middlewares, conftest, lifespan, `error_response` schema, dependencies de DB. Sirven tal cual o con cambios chicos — usar antes de reinventar.
- **Tests de Profiles que rompan** por cambios en código compartido (ej. firma de `User`): **no se arreglan**, se skipean con `@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")` a nivel de clase. El código del test queda visible como referencia de cómo se testea un router/service. Si Mypy protesta por llamadas con firma vieja, agregar `# type: ignore[call-arg]` puntual.
- Arquitectura por capas: `Router → Service → Repository → Model`. Dependencias inyectadas vía FastAPI deps en `app/api/dependencies/`.
- **Modelos rich-object**: los modelos del dominio son **objetos con comportamiento**, no data-holders anémicos. Referencia canónica: [app/repositories/models/order.py](app/repositories/models/order.py) y [app/repositories/models/fulfillment.py](app/repositories/models/fulfillment.py). Eso es: atributos privados (`_id`, `_status`, ...), accessors públicos sin prefijo (`id()`, `status()`), validaciones de invariantes en el `__init__`, y métodos de dominio (`advance_to_shipped`, `confirm_delivery`, ...) que mutan el estado **y** agregan el registro de history en la misma operación. Lógica de derivación también vive en el modelo (ej. `Order.display_status()`).
- **No `@dataclass` para objetos**: el mismo patrón de atributos privados + accessors públicos aplica a los modelos de clientes HTTP (`CartItem`, `StockLockItem`, etc.). `@dataclass` se reserva exclusivamente para schemas de Pydantic/serialización. Nunca para objetos que representen entidades, value objects o datos de servicios externos.
- **Patrón Parametrization para creación desde el boundary router→service**: cuando un router recibe un schema Pydantic con datos de creación que no tiene sentido pasar directamente al service, se crea un objeto intermedio llamado `<Entidad>CreationParametrization` (ej. `OrderCreationParametrization`) en `app/services/models/`. El router traduce su schema a la Parametrization; el service recibe la Parametrization y no sabe que existe Pydantic. Referencia existente: `CreateUserProfileData` sigue este espíritu (candidato a renombrar). **Cuándo no aplica**: cuando la creación es interna al service (ej. `CheckoutService` creando la orden desde el carrito) — en ese caso el service construye el objeto directamente con datos que ya tiene, sin Parametrization.
- **La máquina de estados es responsabilidad del propio modelo**, no un módulo aparte. Cada método de transición valida su precondición inline. Nada de carpeta `state_machines/`.
- **`ConflictError` para transiciones inválidas, `DomainError` para invariantes del constructor**: si el estado actual no permite la operación → `ConflictError` (→ 409 Conflict). Si el objeto se construye con datos inválidos (monto negativo, campo vacío) → `ValueError` o `DomainError` (→ 400). Nunca usar `DomainError` para errores de transición de estado. Si las transiciones se vuelven un grafo complejo / con polimorfismo real, recién ahí se considera extraer (no antes — ver mínimo viable en memory). Para estados simples, `StrEnum` alcanza.
- **Todo acceso a la DB pasa por el repositorio**, incluyendo el setup de tests. Nunca usar `db_session.add()` directamente desde un service, test de service ni test de repositorio — siempre llamar al método correspondiente del repo (e.g., `repo.save(order)`). Lo mismo aplica a modificar objetos de dominio: siempre por su interfaz pública, nunca accediendo a atributos privados `_x` desde afuera del modelo.
- **El repositorio encapsula la gestión de transacciones**: `save()` y otros métodos de escritura del repo commitean internamente — el service **nunca** llama `commit()` ni retiene referencia a `db_session` para gestión de transacciones. La abstracción repo debe ser realizable en memoria sin concepto de commit. Si un método de escritura necesita retornar el ID generado por la DB, hace `flush()` para obtenerlo y luego `commit()` antes de retornar.
- **`get_by_id` en repositorios levanta `NotFoundError`** cuando el objeto no existe — nunca retorna `None`. Si la ausencia es un estado legítimo (ej. "¿hay una orden PENDING para este comprador?"), el método debe tener un nombre diferente (ej. `get_active_by_buyer` → puede retornar `None`). Los métodos de búsqueda por colección (`list_by_*`) retornan lista vacía, no error. Esta separación elimina los guards `if x is None` en los services y delega la responsabilidad al repositorio.
- **No usar wildcards auto-referenciales en asserts de router**: `"detail": response.json()["detail"]` dentro de un `assert response.json() == {...}` siempre pasa y no verifica nada. Reemplazar por el valor conocido exacto (ej. `"detail": "Order 9999 not found"`) o, cuando el mensaje es complejo (ej. error de validación Pydantic), por una aserción de substring en línea separada: `assert "campo_esperado" in response.json()["detail"]`.
- **Un solo enum de estados por entidad**: no crear enums paralelos (ej. `OrderDisplayStatus` separado de `OrderStatus`) para display vs. almacenamiento. Si un estado es derivado (ej. `DELIVERED`, que no se persiste directamente) se agrega al mismo enum y se computa en `display_status()` del modelo.
- **`from __future__ import annotations`**: todo archivo con modelos de dominio o clases que tengan anotaciones de tipo circular usa `from __future__ import annotations` al tope, e `if TYPE_CHECKING:` para los imports que sólo se necesitan en anotaciones. Las anotaciones se escriben **sin comillas** (`def fn(x: Foo) -> Bar`, no `"Foo"`).
- **Timestamps son responsabilidad del objeto**: `created_at` y `updated_at` los setea el modelo en su `__init__` con `datetime.now()`. No se acepta `created_at` como parámetro externo — ni en el constructor del modelo ni en el service. Ninguna capa superior "le dice al objeto cuándo nació".
- **Secciones en clases de servicio y modelo**: los métodos se agrupan con comentarios de sección. Formato canónico: `# ====================== <CATEGORÍA> ====================== #`. Vocabulario oficial:
  - Públicos: `ACCESSING` (accessors simples de instancia), `QUERYING` (métodos que retornan valores o colecciones), `MANAGING` (escritura/mutaciones), `TESTING` (predicados `is*`/`has*` que retornan `bool`).
  - Privados: `PRIVATE - INITIALIZE`, `PRIVATE - ACCESSING`, `PRIVATE - CONFIGURING`, `PRIVATE - HANDLE ERRORS`, `PRIVATE - COMPARING`.
  - En modelos de dominio: `PRIVATE - INITIALIZE`, `ACCESSING` (getters de instancia), `QUERYING` (valores derivados como `display_status`), `MANAGING` (transiciones de estado — antes llamado `MUTATIONS`).
  - En services: `INITIALIZE`, `QUERYING` (métodos que leen y retornan — antes llamado `ACCESSING`), `MANAGING` (escritura), `PRIVATE`.
  - Aplica a toda clase con más de 3 métodos.
- **Saga mínima — estados intermedios solo cuando los servicios externos no son idempotentes**: si Productos y Pagos manejan idempotencia por `order_id`, el retry puede re-llamarlos sin efecto duplicado y los estados `STOCK_LOCK_PENDING`, `PAYMENT_LINK_PENDING`, etc. son redundantes. Diseñar la saga con el mínimo de estados que garantice corrección; agregar estados intermedios solo si hay un side-effect no idempotente que requiera "marcar que ya ocurrió".

## Pendientes a no olvidar

- **Deuda de coverage**: threshold actual en 65% (Plan 2 cerrado). Subir gradualmente hasta 70% (lo que pide el enunciado). Cada plan define su umbral.
- **Deuda de tests/ignores skipeados**: cada `@pytest.mark.skip` y cada `# type: ignore[call-arg]` en tests de Profiles es deuda visible. Revisar en el cleanup final si esos tests todavía sirven como referencia o se pueden borrar limpiamente.
- **Cleanup final de Profiles**: antes del checkpoint final, decidir qué del código de Profiles se borra y qué se conserva como referencia estructural. No necesariamente es un borrado total — el código de Profiles sirve para ver patrones de testing y armado de routers/services.
- **TTL job de órdenes `PENDING`** ([ADR-004](docs/adr/ADR-004-ttl-pending-asyncio-lifespan.md)): diseño cerrado, implementación postergada. Imprescindible antes del checkpoint que evalúe robustez del flujo distribuido (riesgo: stock colgado en demo).
- **Contratos con Productos / Pagos / Carrito**: implementados con stubs en Plan 2. Validar los contratos reales con los otros equipos antes de integración end-to-end (O2/O3/O4 del architecture design).

## Fuera de alcance actual

- Historias **optativas** que tocan Órdenes (34 cupón, 35 cancelar, 36 reembolso, 37 notificaciones). Se decidirá con el equipo si se toman.
- Integración con servicio de **Métricas** (Plan 5 del roadmap, requiere contrato con ese equipo).

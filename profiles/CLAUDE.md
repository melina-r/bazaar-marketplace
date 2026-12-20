# CLAUDE.md — Servicio de Perfiles (Bazaar)

> Contexto y convenciones del servicio de Perfiles. Pensado para que cualquier sesión nueva de Claude (o integrante humano) arranque con la información mínima sin tener que escarbar el repo. Mantener corto: lo que viva acá tiene que ser **no derivable** leyendo `docs/` o el código.

## Idioma y estilo de trabajo

- **Español por default** en conversación y documentación (`docs/`, `CLAUDE.md`).
- **Inglés obligatorio en commits**: el subject y el body del commit van siempre en inglés. Excepción: referencias explícitas al enunciado (ej. `historia 4`) pueden ir en español si es necesario para trazabilidad, pero el verbo imperativo y la descripción siempre en inglés.
- **Inglés obligatorio** en el código Python: nombres de clases, módulos, métodos, variables, excepciones, fixtures de pytest, y nombres de archivos `.py`.
- **Naming estilo Smalltalk (ba-st)**: los nombres de funciones y métodos deben ser explícitos sobre qué hacen y sobre qué operan, sin abreviar. Ya aplicado en el código existente: `get_user_profile_by_user_profile_id` (no `get_by_id`), `admin_block_user_profile` / `admin_activate_user_profile`, `block_user_products` / `activate_user_products` (en `ProductsClient`). Mantener este criterio en código nuevo.
- **Iterativo, no decidido**: planes y artefactos arquitectónicos son borradores discutibles. Antes de modificar `docs/` u otros artefactos importantes, validar con el usuario.
- Presentar **opciones con tradeoffs** cuando haya decisión de diseño, no una sola respuesta cerrada.

## Qué es este repo

- Microservicio **Perfiles** del marketplace Bazaar (TP de ISW2). Es el servicio original de donde se clonó `bazaar-orders`.
- Stack: Python 3.12 (3.13 en el Dockerfile de producción), FastAPI, SQLAlchemy, Alembic, Postgres, pytest, Ruff, Mypy.
- Qué historias del [enunciado](docs/enunciado.md) cubre este servicio → ver README.md (sección "Épicas del enunciado cubiertas").

## Comandos del día a día

> **Quién corre qué**: `make test` y `make check` **los corre el usuario**, no el agente — son lentos y consumen créditos sin valor. El agente edita archivos y le indica al usuario cuándo correr cada cosa.

- `make test` — pytest con cobertura mínima **70%**.
- `make test-only ARGS="..."` — subset de tests sin gate de cobertura (ej. `make test-only ARGS="tests/services -k user_profile"`).
- `make check` — Ruff format + Ruff lint + Mypy.
- `make run-dev` — uvicorn con hot reload en `:8080`.
- `make db-migration m="..."` / `make db-upgrade` / `make db-rollback`.
- `make docs` — regenera `docs/openapi.json` (correr antes de commit si se tocaron endpoints).
- Tests E2E: `cd integration-tests && make test`.

## Commits

> **Quién commitea**: los commits **los aplica el usuario**, no el agente. El agente prepara el mensaje completo (subject + body) y se lo pasa al usuario en chat para que lo aplique.

- **Conventional commits**, validados por `commitlint` (hook `commit-msg`).
- Tipos permitidos (`commitlint.config.mjs`): `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `revert`, `perf`, `ci`, `build`.
- **Mensajes breves**:
  - Subject ≤ 72 chars para legibilidad en `git log --oneline` (el límite duro de `commitlint` es 100).
  - Imperativo presente: `add`, `fix`, `expose`, `close`, no `added` / `closing`.
  - Sin punto final.
  - Body opcional, máximo 3 bullets cortos. Si el cambio se explica solo en el subject, no hay body.
- Cada commit/PR debe **dejar CI verde y ser autocontenido**. No mezclar features no relacionadas.
- Pre-commit hooks ya están instalados; **no usar `--no-verify`** para saltearlos.

## Workflow de planes

Trabajo de tamaño no trivial arranca con un archivo en `docs/plans/plan-<N>-<slug>.md`, basado en [docs/plans/_template.md](docs/plans/_template.md).

**Flujo estándar:**

1. **Exploración**: revisar el repo. *Siempre `git status` y `git diff` primero* — el working tree puede traer cambios uncommitted del usuario que entran como scope del plan.
2. **Diseño**: redactar el plan con checkpoints. Cada CP = 1 commit, con tests listados **por capa** (ver Testing más abajo).
3. **Iteración con el usuario**: presentar el plan, marcar lo opinable, **iterar antes de ejecutar**.
4. **Ejecución**: avanzar CP por CP. Mantener el estado sincronizado en la lista de Progreso (`[ ]` → `[x]`) y en la línea `**Estado:**` de cada CP.
5. **Cierre**: actualizar el frontmatter del plan (`estado: cerrado`, `fecha_cierre`, hashes), confirmar que todos los CPs están `[x]`, y distribuir lecciones: convenciones de código/workflow → este archivo; setup/comandos → `README.md`.

## Testing — capas y convenciones

**Filosofía:** los tests cubren **flujos y funcionalidades**, no objetos pequeños intermedios. Si un objeto (ej. una FastAPI dependency, un schema, una validación trivial) no tiene comportamiento derivable de su API pública, no merece test aislado.

**Principio de aislamiento por capa**: cada suite de tests solo interactúa con **su propia capa**. Los tests de router solo hablan con el `api_client` (nunca acceden a repositorios ni services directamente). Los tests de service solo llaman al service.

**Capas y qué mockea cada una** (ver `tests/api/routers/`, `tests/services/`, `tests/clients/`):

| Capa | Qué prueba | Qué mockea | Qué pega real |
|---|---|---|---|
| **Router** (`tests/api/routers/`) | Contrato HTTP: status, body, headers de respuesta, validaciones de input. | Si el endpoint llama servicios externos (Productos), `pytest_httpx` mockea la HTTP call. | DB de prueba (Postgres real). |
| **Service** (`tests/services/`) | Lógica de negocio. | Solo el `ProductsClient` externo, con `pytest_httpx` o un stub del protocolo (`app/services/protocols/products_service.py`). El repositorio no se mockea. | DB de prueba. |
| **Client** (`tests/clients/`) | Request HTTP enviado (URL, headers, body), parseo de respuesta, manejo de errores de red. | El servicio externo vía `pytest_httpx`. | Nada. |

- **No hay tests de repositorio separados**: los de service ya cubren esos casos contra una DB real de prueba.
- Los tests que ejercitan código que llama a un servicio externo via HTTP **siempre** mockean con `pytest_httpx`. Nunca `MagicMock` del client.
- **Tests de error van más allá del happy path**: cubrir 4xx/5xx y `httpx_mock.add_exception` para errores de red (ver `test_products_client.py`).

**Estilo de los archivos de test** (referencia canónica: [tests/services/test_user_profile_service.py](tests/services/test_user_profile_service.py)):

- **Una clase `TestX` por archivo**, con secciones marcadas por comentarios con formato único: `# ====================== NOMBRE ====================== #` — exactamente 22 `=` a cada lado, siempre con `#` al final.
- **Setup vía fixture `setup` autouse dentro de la clase** que setea `self._db_session` y el service/repo bajo prueba.
- **Los datos del escenario los arma la propia clase de test con métodos helper `_xxx()`** (ej. `_user_id()`). No usar factories externas.
- Threshold de coverage: **70%** (`Makefile`, `--cov-fail-under=70`).

## Convenciones no derivables del código

- **Paths sin prefijo `/api/v1/`**. El versionado lo hace el Gateway. En el código se monta `/user-profiles/...`, `/admin/user-profiles/...`, `/metrics/...`.
- **`/me` solo para el usuario actual** (`GET /user-profiles/me`). Acciones y lecturas por id van por el path del recurso, sin `/me`.
- **Identidad del usuario actual**: `UserDependency` (`app/api/dependencies/user.py`) wrappea los headers que propaga el Gateway — `X-User-ID` (Firebase UID) y `X-User-Role` — en un `User(user_id, role)`. **Este servicio es el que origina el `profile_id`** (no lo recibe de otro servicio): otros servicios del marketplace (ej. Órdenes) reciben `X-User-Profile-ID` del Gateway pero ese header se resuelve a partir de los perfiles que vive acá.
- **PKs secuenciales**: `IntPK` (`BigInteger` autoincrement, ver `app/repositories/models/base_model.py`). No UUID.
- **Paginación**: query params `page: Annotated[int, Query(ge=1)] = 1` y `page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20` (ver `admin_router.py`). La respuesta lleva `data`, `page`, `page_size`, `count` (ver `MultipleUserProfilesResponseSchema`).
- **Política de excepciones**: agregar clases nuevas en `app/exceptions/` solo cuando el HTTP status necesario no está cubierto por las existentes (`NotFoundError`, `ConflictError`, `DomainError`, `PermissionsError`, `InvalidInputError`, `StorageError`, `ProductsServiceUnavailableError`). Cada excepción guarda `self.detail: str` en el constructor — no llaman a `super().__init__(detail)`, así que `pytest.raises(..., match=...)` no matchea contra el mensaje por defecto; para verificar el mensaje en tests, asertar `exc_info.value.detail` explícitamente.

## Convención de archivos del dominio

- Arquitectura por capas: `Router → Service → Repository → Model`. Dependencias inyectadas vía FastAPI deps en `app/api/dependencies/`.
- **Modelos de servicio (`app/services/models/`) son rich objects**: atributos privados (`_username`, `_role`, ...) y accessors públicos sin prefijo (`username()`, `role()`). Referencia: `app/services/models/user.py`, `create_user_profile_data.py`.
- **Modelos de repositorio (`app/repositories/models/`) son SQLAlchemy mappings** con atributos públicos directos (`user_profile.username`) — no llevan el patrón rich-object, son data-holders de persistencia.
- **Clients HTTP externos** (`app/clients/`) tienen su contrato definido como `Protocol` en `app/services/protocols/` (ej. `products_service.py` para `ProductsClient`), de forma que el service depende de la interfaz y no de la implementación HTTP concreta — facilita mockear en tests de service sin `pytest_httpx`.

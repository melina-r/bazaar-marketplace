# CLAUDE.md — Servicio de Productos (Bazaar)

> Contexto y convenciones del servicio de Productos. Pensado para que cualquier sesión nueva de Claude (o integrante humano) arranque con la información mínima sin tener que escarbar el repo. Mantener corto: lo que viva acá tiene que ser **no derivable** leyendo el código.

## Idioma y estilo de trabajo

- **Español por default** en conversación y documentación, y nombres de dominio en schemas/responses (ej. `pageSize`, `searchTerm`).
- **Inglés obligatorio en commits**: el subject y el body del commit van siempre en inglés.
- **Inglés obligatorio** en el código Python: nombres de clases, módulos, métodos, variables, excepciones, fixtures de pytest, y nombres de archivos `.py`. Sin excepción.
- **Naming explícito, sin abreviar**: si el complemento agrega claridad, incluirlo (`get_catalog` con filtros explícitos en los parámetros antes que sobrecargar nombres genéricos). Ante dudas, agregar el complemento (`_for_seller`, `_by_id`).
- Workflow **TDD estricto**: los tests se escriben **antes** del código de producción. Al terminar de escribir los tests el agente se detiene y le indica al usuario que los corra (`make test`). Solo cuando el usuario confirma que fallan (rojo esperado) el agente avanza a escribir el código mínimo para hacerlos pasar.
- **Iterativo, no decidido**: planes y artefactos de diseño son borradores discutibles. Presentar **opciones con tradeoffs** cuando haya decisión de diseño, no una sola respuesta cerrada.

## Qué es este repo

- Microservicio **Productos** del marketplace Bazaar (TP de ISW2 — 2026 C1, equipo de 5 integrantes).
- Stack: Python 3.12, FastAPI, SQLAlchemy, Alembic, Postgres, pytest, Ruff, Mypy, boto3 (S3 para imágenes de producto).

## Documentos clave

- [docs/enunciado.md](docs/enunciado.md) — enunciado del TP. Qué historias cubre este servicio → ver README.md (sección "Épicas del enunciado cubiertas").
- [docs/adr/](docs/adr/) — ADRs formales (catálogo de categorías hardcodeado).
- [docs/plans/](docs/plans/) — planes de implementación detallados. `_template.md` es la base para nuevos planes; los planes cerrados quedan como referencia histórica con `estado: cerrado` en el frontmatter.

## Comandos del día a día

> **Quién corre qué**: `make test` y `make check` son lentos — si el usuario no indicó lo contrario, ejecutarlos vos mismo está bien, pero confirmá con el usuario antes de aplicar fixes basados en su resultado.

- `make test` — pytest con cobertura mínima **70%** (`--cov-fail-under=70`).
- `make check` — `check-formatting` (Ruff format) + `check-linting` (Ruff lint) + `check-typing` (Mypy).
- `make run-dev` — uvicorn con hot reload en `:8080`.
- `make docs` — regenera `docs/openapi.json` desde el código (correr antes de commit si se tocaron endpoints/schemas).
- `make db-migration m="..."` / `make db-upgrade` / `make db-rollback`.
- Tests E2E: `cd integration-tests && make test` (Postman/Newman contra contenedores reales).

## Commits

- **Conventional commits**, validados por `commitlint` (`commitlint.config.mjs`, hook `commit-msg` vía pre-commit).
- Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `revert`, `perf`, `ci`, `build`.
- Imperativo presente, subject corto, sin punto final.
- Pre-commit se instala con `make install-requirements-dev`; **no usar `--no-verify`** para saltearlo.

## Workflow de planes

Todo trabajo de tamaño no trivial (una feature, un fix con varios pasos) arranca con un archivo en `docs/plans/plan-<slug>.md`, basado en [docs/plans/_template.md](docs/plans/_template.md).

**Flujo estándar:**

1. **Phase 1 — Exploración**: revisar el repo. *Siempre `git status` y `git diff` primero* — el working tree puede traer cambios uncommitted del usuario que entran como scope del plan.
2. **Phase 2 — Diseño**: redactar el plan con checkpoints. Cada CP = 1 commit, con tests listados **por capa** (ver sección Testing más abajo). Reservar tests solo para flujos/funcionalidades; no testear objetos intermedios (su cobertura llega cuando un router/service los consume).
3. **Phase 3 — Iteración con el usuario**: presentar el plan, marcar lo opinable, **iterar antes de ejecutar**. Iterar el plan ahorra commits sin valor — un plan que arranca con muchos CPs suele cerrar en menos después de podar.
4. **Phase 4 — Ejecución**: avanzar CP por CP. Mantener **el estado en sincro en dos lugares del archivo del plan**: la lista de Progreso (`[ ]` → `[x]`) y la línea `**Estado:**` dentro de cada CP (`pending` → `in_progress` → `completed`). Esto permite que cualquier agente o integrante nuevo vea el estado actual abriendo solo el plan.

   **Granularidad de commits dentro de un CP**: si un CP toca más de una capa (ej. service + router), dividirlo en sub-commits por capa y detenerse entre cada uno. Orden canónico: repositorio → service (con tests) → schemas → router (con tests). Nunca mezclar tests de service y tests de router en el mismo commit. Cada sub-commit deja CI verde.
5. **Phase 5 — Cierre**: actualizar el frontmatter del plan (`estado: cerrado`, `fecha_cierre`, lista de hashes), confirmar que todos los CPs están `[x]`.

**Lecciones aprendidas** no van a un archivo histórico. Después de cada plan, cada aprendizaje se traduce en una **regla viva**:
- Convenciones de código/workflow del agente → este archivo (`CLAUDE.md`).
- Setup, comandos, instalación → `README.md`.

## Testing — capas y convenciones

**Filosofía:** los tests cubren flujos y funcionalidades, no objetos pequeños intermedios sin comportamiento propio.

**Capas actuales** (no hay capa Client todavía — `httpx` está comentado en `requirements.txt`; el servicio no llama a otros microservicios por HTTP, solo recibe headers ya validados del Gateway y habla con S3 vía boto3):

| Capa | Qué prueba | Setup de datos | Qué mockea |
|---|---|---|---|
| **Router** (`tests/api/routers/`) | Contrato HTTP: status, body, headers. | Llamadas a `api_client` ([tests/conftest.py](tests/conftest.py)). | `get_image_storage` se overridea con `FakeImageStorage` (sin pegarle a S3 real). |
| **Service** (`tests/services/`) | Orquestación, reglas de dominio, manejo de errores. | Llamadas al propio service. | Igual que arriba si el flujo sube imágenes. |
| **Repository** (`tests/repositories/model/`) | Queries, side effects en DB, invariantes del modelo. | Llamadas al propio repo/modelo. | Nada — DB de test real (Postgres). |
| **Storage** (`tests/storage/`) | Contrato de `ImageStorage`/`DevStubImageStorage`: validación de content-type, tamaño, manejo de errores de S3. | Objetos en memoria + `s3_client` mockeado. | boto3 client. |

- Cobertura mínima: **70%** (gate del Makefile).
- DB de test real vía Postgres (`engine_test` en `tests/conftest.py`), nunca mocks de SQLAlchemy.

## Convenciones no derivables del código

- **Paths sin prefijo `/api/v1/`** (el versionado lo hace el Gateway): `/products`, `/products/me`, `/products/{id}`, `/catalog`, `/admin/products...`, `/internal/user-profiles/{seller_id}/block|activate`.
- **`/me` solo para listados** del usuario actual (`GET /products/me`). Acciones y lecturas por id van por el path del recurso, sin `/me`.
- **Headers del Gateway**: `UserDependency` ([app/api/dependencies/user.py](app/api/dependencies/user.py)) wrappea `X-User-ID`, `X-User-Profile-ID` y `X-User-Role` en un `User(user_id, profile_id, role)` con `is_admin()`. `seller_id` en el dominio es siempre `profile_id`, no el Firebase UID.
- **`/internal/*` no pasa por el Gateway** y no tiene auth a nivel código — la restricción de quién puede invocarlo vive en la capa de red/IAM. No exponer estos endpoints al exterior en desarrollo local.
- **Modelos rich-object**: atributos privados (`_id`, `_status`, ...), accessors públicos sin prefijo (`id()`, `seller_id()`, `status()`), validaciones de invariantes en el `__init__` (`ValueError` si el dato es inválido). Referencia canónica: [app/repositories/models/product.py](app/repositories/models/product.py).
- **Secciones de métodos con comentario**: `# ====================== CATEGORÍA ====================== #`. Vocabulario usado en este repo: `PRIVATE - INITIALIZE`, `PRIVATE - ENCODE/DECODE ...`, `ACCESSING`, `SYNC`, `MANAGING - <ENTIDAD>`, `BLOCK/ACTIVATE`. Aplica a clases con más de 3 métodos.
- **`StrEnum` para estados/categorías**: `ProductStatus` (`ACTIVE`/`PAUSED`), `ProductAdminStatus` (`ALLOWED`/`BLOCKED`), `ProductCategory`, `CatalogSort`. Un solo enum por concepto — no separar enums paralelos para variantes de display.
- **Historial de cambios**: `ProductStatusHistoryRecord`, tabla append-only, registrada en `_syncronize_status`/`_syncronize_admin_status` del propio modelo (la transición y el registro de historial se hacen en la misma operación, no en una capa aparte).
- **`IntPK` autoincremental**, no UUID, igual que el resto de los servicios del equipo.
- **Excepciones de dominio simples** en `app/exceptions/` (`ConflictError`, `NotFoundError`, `InvalidInputError`, `PermissionsError`, `StorageError`), todas con la misma forma (`__init__(self, detail: str)`). Reusar las existentes antes de crear una nueva; solo agregar una clase si el HTTP status necesario no está cubierto.
- **Paginación**: query params `page` (≥1) y `pageSize` (1–50), respuesta con `PaginationResponseSchema`. El service recibe `page`/`page_size` y los traduce a `limit`/`offset` para el repo.
- **Storage de imágenes abstraído** en `app/storage/`: `ImageStorage` (boto3/S3 real, valida content-type y tamaño máximo 5MB) vs. `DevStubImageStorage` (in-memory, para desarrollo local sin bucket configurado). Inyectado vía `get_image_storage` ([app/api/dependencies/image_storage.py](app/api/dependencies/image_storage.py)); los tests lo overridean con un fake (`FakeImageStorage` en `tests/conftest.py`).
- **Todo acceso a la DB pasa por el repositorio** (`app/repositories/product_repository.py`). No usar `db_session.add()`/`commit()` directamente desde un service o test que no sea de repositorio.

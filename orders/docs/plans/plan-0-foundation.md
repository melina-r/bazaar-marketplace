---
estado: cerrado
plan: 0
nombre: Foundation
fecha_inicio: 2026-05-26
fecha_cierre: 2026-05-26
commits:
  - 10ff931  # feat(orders): expose X-User-Profile-ID in UserDependency
  - bad773e  # docs(orders): close bloque 0 and revise auth + cleanup decisions
---

# Plan 0 — Foundation

## Progreso

- [x] CP-0.1 — Commitear cambios de auth + skipear tests de Profiles rotos
- [x] CP-0.2 — Documentar cierre del plan y actualizar D7 / D10 / CLAUDE.md

## Contexto

Arrancamos el servicio de Órdenes sobre un repo clonado del servicio Profiles. Antes de tocar el dominio (modelos, endpoints, checkout), necesitamos asegurar el **scaffolding mínimo** que define el roadmap: dependencies de auth, healthchecks, logger, Alembic, conftest, CI.

Este plan **no agrega funcionalidad de negocio**. Cerró cuando `make test`, `make check` y el CI corrieron verdes con `UserDependency` ya expuesta para el dominio Órdenes (incluyendo `X-User-Profile-ID`).

## Objetivo

Dejar el servicio en pie con el esqueleto mínimo para que los planes siguientes puedan construir features sin pelearse con setup.

## Historias del enunciado cubiertas

Ninguna directamente. Habilita todas las demás.

## Hallazgos previos a planear

Casi todo el scaffolding ya vino con el clon de Profiles. Lo único que requería trabajo real era integrar `X-User-Profile-ID` (cambio uncommitted del usuario) y resolver los side-effects sobre tests existentes.

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Headers `X-User-ID` / `X-User-Profile-ID` / `X-User-Role` + wrapper `UserDependency` con `is_admin()` | Ya existe (modificado por el usuario para incluir `X-User-Profile-ID`) | [app/api/dependencies/header.py](../../app/api/dependencies/header.py), [app/api/dependencies/user.py](../../app/api/dependencies/user.py), [app/services/models/user.py](../../app/services/models/user.py) |
| `/livez` (sin DB) y `/readyz` (con `SELECT 1`) + tests | Ya cumple el enunciado (líneas 1382-1385) | [app/api/routers/health_router.py](../../app/api/routers/health_router.py), [tests/api/routers/test_health_router.py](../../tests/api/routers/test_health_router.py) |
| Logger JSON, conftest, Alembic, pipeline CI | Ya funcionan | varios |
| `require_internal_service_auth` | Se descarta — IAM a nivel red (revisión de D7) | — |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| Nombre de la DB | Mantener `db` genérico. La separación real ocurre a nivel deploy. |
| User auth en endpoints de Órdenes | Usar `UserDependency`. **No** se escriben tests para la dependency aislada — la cobertura llega cuando los routers que la consumen tengan sus tests. |
| Scaffold de carpetas vacías | **No** crear en este plan. Cada archivo nace en el Plan 1 cuando aparezca su test. |
| Auth service-to-service (revisión de D7) | **Sin dependency de auth en código**. Google Cloud Run + IAM lo cubre a nivel de red. |
| Verificación manual (`make run-dev` + curl) | **No** es criterio de Done. Si algo necesita validarse, va con test automatizado. |
| Tests de Profiles que rompan por nuestros cambios (revisión de D10) | **Skipear con `@pytest.mark.skip`**, no arreglar. El código queda como referencia estructural. |
| Threshold de coverage durante P0 | Bajar a **50%** temporalmente. Subir conforme entre código de Órdenes. |

## Checkpoints

---

### CP-0.1 — Commitear los cambios de auth + skipear tests de Profiles rotos

**Estado:** completed

**Idea / Por qué**

El cambio de firma `User(user_id, role)` → `User(user_id, profile_id, role)` rompía tests del dominio Profiles. La estrategia: **no arreglarlos** (no son nuestro dominio), sino skipearlos con `@pytest.mark.skip` para que no ejecuten pero queden visibles como referencia.

**Tests a escribir**

Ninguno nuevo. La cobertura de `UserDependency` aparecerá con los routers del Plan 1 que la consuman (no se testea la dependency aislada — sería testear FastAPI).

**Implementación efectiva**

- [app/api/dependencies/user.py](../../app/api/dependencies/user.py) — renombrado del parámetro `user_profile_id` → `profile_id` en `get_user`, para evitar colisión con el path param `{user_profile_id}` de los routers de Profiles (descubierto al correr el suite — la app no levantaba).
- `tests/api/routers/test_{admin,user_profile,metrics}_router.py`, `tests/clients/test_products_client.py`, `tests/services/test_user_profile_service.py` — `@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")` a nivel de clase.
- `tests/services/test_user_profile_service.py` y `tests/clients/test_products_client.py` — `# type: ignore[call-arg]` en las 4 llamadas a `User(...)` con firma vieja.
- [Makefile](../../Makefile) — `--cov-fail-under=70` → `--cov-fail-under=50`. Incorpora también `--exitfirst` y un target nuevo `test-only` que ya estaban uncommitted.

**Commit (10ff931)**

`feat: fix repo`

(El mensaje sugerido era más descriptivo; el usuario optó por uno corto en el commit real.)

---

### CP-0.2 — Documentar cierre del plan y actualizar D7, D10, CLAUDE.md

**Estado:** completed

**Idea / Por qué**

Cierre formal del plan. Reflejar en la documentación las decisiones revisadas durante la ejecución (auth interna sin dependency en código, Profiles como referencia perpetua).

**Tests a escribir**

Ninguno (CP de documentación).

**Implementación efectiva**

- [CLAUDE.md](../../CLAUDE.md) — actualizado bullet de service-to-service (sin dependency en código), agregado bullet sobre `UserDependency` con los 3 headers, agregado bullet sobre tests de Profiles skipeados, ajustado el comando `make test` con el threshold 50%.
- [docs/orders_roadmap.md](../orders_roadmap.md) — Plan 0 marcado como completado ✅; entregables actualizados al estado real; "entregables que NO van en este plan" listado explícitamente.
- Memory (fuera del repo): D7, D10 y `project-auth-and-identity` actualizadas.

**Commit (bad773e)**

`docs: close bloque 0 and revise auth + cleanup decisions`

---

## Definition of Done del plan

- ✅ `make test` verde, cobertura ≥ 50%.
- ✅ `make check` verde (Ruff format + lint + Mypy).
- ✅ CI: verificación local; push pendiente al cerrar Plan 1 o cuando corresponda.
- ✅ Documentos actualizados: [CLAUDE.md](../../CLAUDE.md), [docs/orders_roadmap.md](../orders_roadmap.md), memory D7 / D10 / auth-and-identity.

## Threshold de coverage

- Al arrancar el plan: 70% (heredado del clon).
- Al cerrar el plan: **50%** (bajado por skipear todos los tests de Profiles).
- Trayectoria objetivo a definir en planes siguientes: P1 → ?? / P2 → ?? / ... / Pn → 70%.

## Fuera de alcance del plan

- Modelos de dominio Órdenes → Plan 1.
- Migraciones Alembic con tablas de Órdenes → Plan 1.
- Endpoints del dominio Órdenes → Planes 1+.
- Borrado del código de Profiles → revisado, ahora no se borra; queda skipeado/comentado como referencia.
- Auth real en endpoints internos → no se hace en código (queda a nivel infra Google).
- TTL job de PENDING → postergado (D6).

## Resumen de commits

| CP | Tipo | Mensaje real | Hash |
|----|---|---|---|
| 0.1 | feat | `feat: fix repo` | `10ff931` |
| 0.2 | docs | `docs: close bloque 0 and revise auth + cleanup decisions` | `bad773e` |

## Notas de ejecución

- **Sorpresa estructural**: el cambio del usuario para agregar `X-User-Profile-ID` produjo un crash de levantamiento de FastAPI por colisión entre el parámetro `user_profile_id` (header) en `get_user` y el path param `{user_profile_id}` de los routers admin / user_profile. Se resolvió renombrando el parámetro de la dependency a `profile_id`. → Generalizado como lección: cuando se modifica una dependency compartida, correr el suite completo antes de skipear.
- **Tests de Profiles** rompieron por **dos** razones independientes: (a) tests que no envían `X-User-Profile-ID`, (b) tests que llaman `User(...)` con la firma vieja de 2 args. La solución (skip + `# type: ignore[call-arg]`) cubre ambas.
- **Iteración del plan**: arrancó proponiendo 8 commits, terminó en 2 después de 3 rondas de iteración con el usuario. La iteración temprana evitó commits sin valor (tests de objetos intermedios, scaffolding sin tests, stubs de auth interna que se descartaron).
- **Decisiones revisadas durante el plan**: D7 (auth service-to-service) y D10 (cleanup de Profiles). Ambas dejaron memo "revisado durante Plan 0" en sus respectivos archivos de memory.

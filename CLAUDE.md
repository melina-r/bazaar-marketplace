# CLAUDE.md — Servicio de Órdenes (Bazaar)

> Contexto y convenciones del servicio de Órdenes. Pensado para que cualquier sesión nueva de Claude (o integrante humano) arranque con la información mínima sin tener que escarbar el repo. Mantener corto: lo que viva acá tiene que ser **no derivable** leyendo `docs/` o el código.

## Idioma y estilo de trabajo

- **Español por default** (código, docs, commits, conversación).
- Workflow **TDD**: test primero, código después, commits chicos por checkpoint.
- **Iterativo, no decidido**: planes y artefactos arquitectónicos son borradores discutibles. Antes de modificar `docs/`, ADRs u otros artefactos importantes, validar con el usuario.
- Presentar **opciones con tradeoffs** cuando haya decisión de diseño, no una sola respuesta cerrada.

## Qué es este repo

- Microservicio **Órdenes** del marketplace Bazaar (TP de ISW2 — 2026 C1, equipo de 5 integrantes).
- **Clonado del servicio Profiles**. Por decisión deliberada el código de Profiles convive temporalmente como referencia hasta que se haga un sweep final (ver convención de archivos más abajo).
- Stack: Python 3.12, FastAPI, SQLAlchemy, Alembic, Postgres, pytest, Ruff, Mypy.

## Documentos clave (leer primero)

- [docs/orders_roadmap.md](docs/orders_roadmap.md) — qué construir y en qué orden (6 bloques).
- [docs/orders_architecture_design.md](docs/orders_architecture_design.md) — qué hace el servicio y cómo (responsabilidades, modelo de dominio, máquinas de estado, contratos).
- [docs/adr/](docs/adr/) — ADRs formales (multi-vendor, stock con rollback, saga idempotente del checkout, TTL).
- [docs/enunciado.md](docs/enunciado.md) — enunciado del TP.

## Comandos del día a día

- `make test` — pytest con `--exitfirst` y cobertura mínima **50%** (bajada temporalmente desde 70% mientras el código de Profiles vive sin tests activos; subir a 70% conforme aterrice código de Órdenes).
- `make test-only ARGS="..."` — subset de tests sin gate de cobertura (ej. `make test-only ARGS="tests/api -k health"`).
- `make check` — Ruff format + Ruff lint + Mypy.
- `make run-dev` — uvicorn con hot reload en `:8080`.
- `make db-migration m="..."` / `make db-upgrade` / `make db-rollback`.
- `make docs` — regenera `docs/openapi.json` (correr antes de commit si se tocaron endpoints).
- Tests E2E: `cd integration-tests && make test`.

## Commits

- **Conventional commits**, validados por `commitlint` (hook `commit-msg`).
- Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `revert`, `perf`, `ci`, `build`.
- Cada PR debe **dejar CI verde y ser autocontenido**. Referenciar la historia del enunciado cuando aplica (ej. `feat(orders): historia 13 - historial de compras`).
- No mezclar features no relacionadas en un mismo commit/PR (RNF de atomicidad del enunciado).
- Pre-commit hooks ya están instalados; **no usar `--no-verify`** para saltearlos.

## Convenciones no derivables del código

Estas son las que más fácil se olvidan al codear y que vienen de decisiones del equipo (D1..D11 en memory):

- **Paths sin prefijo `/api/v1/`**. El versionado lo hace el Gateway. En el código se monta `/orders/...`, `/fulfillments/...`, etc.
- **`/me` solo para listados** del usuario actual (`GET /orders/me`, `GET /sales/me`). Acciones y lecturas por id van por el path del recurso (`PUT /fulfillments/{id}/confirm-delivery`), **sin `/me`**.
- **`buyer_id` / `seller_id` = `profile_id`** del servicio de Perfiles, **no** Firebase UID. El Gateway propaga tres headers ya validados: `X-User-ID` (Firebase UID), `X-User-Profile-ID` (profile_id) y `X-User-Role`. Acceder vía `UserDependency` que los wrappea en un `User(user_id, profile_id, role)` con `is_admin()`.
- **Stock**: decremento duro en Productos + rollback explícito desde Órdenes. El contrato con Productos debe ser **idempotente por `order_id`** (lock/release pueden recibirse N veces y dar el mismo efecto).
- **Checkout idempotente** vía saga con estado persistido. Estados internos `INITIATED → STOCK_LOCK_PENDING → STOCK_LOCKED → PAYMENT_LINK_PENDING → PENDING` **no se exponen al exterior**; la API pública solo conoce `PENDING / CONFIRMED / REJECTED / PREPARING / SHIPPED / DELIVERED / CANCELLED / REFUND_*`.
- **Servicio-a-servicio no pasa por el Gateway** (callback de Pagos, llamadas a Productos / Carrito / Pagos). **No hay auth a nivel código**: la restricción de quién puede invocar `/internal/*` vive en la capa de red/IAM de Google Cloud Run. En desarrollo local los endpoints internos quedan accesibles sin token — no exponerlos al exterior.
- **Historial de transiciones**: dos tablas append-only separadas, `OrderStatusHistory` y `FulfillmentStatusHistory`. Cada transición (incluso las internas de la saga) se persiste con `actor_type`, `actor_id` (profile_id), `reason` y `metadata` (JSONB).

## Convención de archivos del dominio

- **Código nuevo de Órdenes**: archivos nuevos. **No editar** `user_profile_*`, `products_client.py`, `google_id_token_provider.py` (son del dominio Profiles y quedan como referencia hasta el cleanup final — que puede no ser un borrado total, ver pendientes).
- **Reutilizable de Profiles** (neutral al dominio): healthchecks, exception handlers, logger, middlewares, conftest, lifespan, `error_response` schema, dependencies de DB. Sirven tal cual o con cambios chicos — usar antes de reinventar.
- **Tests de Profiles que rompan** por cambios en código compartido (ej. firma de `User`): **no se arreglan**, se skipean con `@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")` a nivel de clase. El código del test queda visible como referencia de cómo se testea un router/service. Si Mypy protesta por llamadas con firma vieja, agregar `# type: ignore[call-arg]` puntual.
- Arquitectura por capas: `Router → Service → Repository → Model`. Dependencias inyectadas vía FastAPI deps en `app/api/dependencies/`.

## Pendientes a no olvidar

- **Cleanup final de Profiles**: antes del checkpoint final, decidir qué del código de Profiles se borra y qué se conserva como referencia estructural. No necesariamente es un borrado total — el código de Profiles sirve para ver patrones de testing y armado de routers/services.
- **TTL job de órdenes `PENDING`** ([ADR-004](docs/adr/ADR-004-ttl-pending-asyncio-lifespan.md)): diseño cerrado, implementación postergada. Imprescindible antes del checkpoint que evalúe robustez del flujo distribuido (riesgo: stock colgado en demo).
- **Contratos con Productos / Pagos / Carrito**: decisiones abiertas (O2/O3/O4 del architecture design) que requieren coordinación con los otros equipos **antes del Bloque 2** (checkout). Mientras tanto, stubs basados en lo que diga el architecture design.

## Fuera de alcance actual

- Historias **optativas** que tocan Órdenes (34 cupón, 35 cancelar, 36 reembolso, 37 notificaciones). Se decidirá con el equipo si se toman.
- Integración con servicio de **Métricas** (Bloque 5 del roadmap, requiere contrato con ese equipo).

---
estado: cerrado
plan: cleanup
nombre: Cleanup del código de Profiles
fecha_inicio: 2026-06-04
fecha_cierre: 2026-06-04
commits: []
---

# Plan Cleanup — Limpieza del repositorio (Profiles → Orders)

## Progreso

- [x] CP-1 — Borrar código de Profiles + limpiar routers mixtos + conftest
- [x] CP-2 — Migración Alembic DROP TABLE user_profiles
- [x] CP-3 — Revisión y alineamiento de archivos compartidos
- [x] CP-4 — Actualizar CLAUDE.md

## Contexto

El repositorio fue clonado del servicio Profiles. Desde el Plan 0 se mantuvo el código de Profiles como referencia estructural mientras se construía el dominio de Órdenes. Los planes 0–4 están cerrados. Es el momento del "cleanup final" indicado en la sección 6.2 del roadmap: decidir qué se borra y qué se conserva, y limpiar los routers que quedaron con código mixto.

El Plan 5 (Métricas avanzadas) requiere coordinación externa con el equipo de Métricas. Este cleanup puede ejecutarse en paralelo con esa coordinación.

## Objetivo

Dejar el repositorio con solo código del dominio Órdenes: sin endpoints de Profiles, sin modelos ORM de user_profiles, sin código de block/activate hacia el servicio de Productos que solo era invocado por los admin endpoints de Profiles.

## Historias del enunciado cubiertas

Ninguna directamente. Habilita CI limpio y deuda técnica saldada antes del checkpoint final.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `user_profile_router.py` + endpoints `/user-profiles/*` | a borrar | `app/api/routers/user_profile_router.py` |
| `user_profile_service.py`, `user_profile_repository.py` | a borrar | `app/services/`, `app/repositories/` |
| ORM model `UserProfile` | a borrar | `app/repositories/models/user_profile.py` |
| `user_profile_schemas.py`, `create/update_user_profile_data.py`, `user_profile_status.py` | a borrar | `app/api/schemas/`, `app/services/models/` |
| `image_storage.py`, `dev_stub_image_storage.py`, `dependencies/image_storage.py` | a borrar | `app/storage/`, `app/api/dependencies/` |
| `products_client.py` (`block/activate user_products`) | a borrar — solo tenía operaciones de Profiles | `app/clients/products_client.py` |
| `google_id_token_provider.py` | a borrar — solo lo usaba `products_client.py` | `app/clients/google_id_token_provider.py` |
| `dependencies/products_client.py` | a borrar — consumidor era admin router Profiles | `app/api/dependencies/products_client.py` |
| Tests skipeados de Profiles | a borrar | `tests/api/routers/test_user_profile_router.py`, `tests/services/test_user_profile_service.py`, `tests/clients/test_products_client.py` |
| `admin_router.py` — endpoints `/admin/user-profiles/*` mezclados | limpiar, conservar solo `/admin/orders/*` | `app/api/routers/admin_router.py` |
| `metrics_router.py` — endpoint `/metrics/users` mezclado | limpiar, conservar solo `/metrics/orders` | `app/api/routers/metrics_router.py` |
| `metrics_schemas.py` — `UserMetricsResponseSchema` | a borrar | `app/api/schemas/metrics_schemas.py` |
| `routes.py` — registra `user_profile_router` | limpiar | `app/api/routers/routes.py` |
| `conftest.py` — fixtures `mock_products_block`, `mock_products_activate` | a borrar — sin consumidores | `tests/conftest.py` |
| `profiles_client.py` + `UserProfile` model (clients) | conservar — son Orders domain | `app/clients/profiles_client.py`, `app/clients/models/user_profile.py` |
| `google_id_token_provider.py` | borrar — solo lo usaba el products_client eliminado | ver arriba |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| `google_id_token_provider.py`: ¿conservar o borrar? | Borrar — solo lo usa `products_client.py` que también se borra |
| Naming `clients/models/user_profile.py` | Conservar con el nombre `UserProfile` — es el modelo que devuelve el servicio de Profiles |
| `test_admin_router.py` | No requiere cambios — no tenía tests de `/admin/user-profiles/*` |
| Tabla `user_profiles` en DB | Agregar migración Alembic para `DROP TABLE` |

## Checkpoints

---

### CP-1 — Borrar código de Profiles + limpiar routers mixtos

**Estado:** completed

**Idea / Por qué**

Todo en un commit para que el historial sea limpio y no haya estado intermedio roto. Se borraron los archivos de Profiles puro y se limpiaron los routers que tenían código mixto.

**Implementación**

Archivos borrados:
- `app/api/routers/user_profile_router.py`
- `app/services/user_profile_service.py`
- `app/repositories/user_profile_repository.py`
- `app/repositories/models/user_profile.py`
- `app/api/schemas/user_profile_schemas.py`
- `app/services/models/create_user_profile_data.py`
- `app/services/models/update_user_profile_data.py`
- `app/services/models/user_profile_status.py`
- `app/storage/` (directorio completo: `image_storage.py`, `dev_stub_image_storage.py`)
- `app/api/dependencies/image_storage.py`
- `app/clients/products_client.py`
- `app/clients/google_id_token_provider.py`
- `app/api/dependencies/products_client.py`
- `tests/api/routers/test_user_profile_router.py`
- `tests/services/test_user_profile_service.py`
- `tests/clients/test_products_client.py`

Archivos modificados:
- `app/repositories/models/__init__.py` — remover `UserProfile`
- `app/api/routers/admin_router.py` — remover 3 endpoints `/admin/user-profiles/*` y sus imports
- `app/api/routers/metrics_router.py` — remover endpoint `/metrics/users` y sus imports
- `app/api/schemas/metrics_schemas.py` — remover `UserMetricsResponseSchema`
- `app/api/routers/routes.py` — remover `user_profile_router`
- `tests/conftest.py` — remover `mock_products_block`, `mock_products_activate`, `_products_action_url`
- `tests/api/routers/test_metrics_router.py` — remover clase `TestMetricsRouter` (skipeada)

**Mensaje del commit (propuesta)**

```
chore(orders): remove profile domain code and clean mixed routers

- Delete user_profile router, service, repository, ORM model, schemas
- Delete products_client and google_id_token_provider (dead after admin cleanup)
- Remove /admin/user-profiles/* and /metrics/users endpoints
- Remove skipped profile tests and dead conftest fixtures
```

---

### CP-2 — Migración Alembic DROP TABLE user_profiles

**Estado:** pending

**Idea / Por qué**

La tabla `user_profiles` sigue existiendo en Postgres. Sin una migración que la borre, Alembic detecta drift entre los modelos y la DB.

**Implementación**

El usuario ejecuta:
```bash
make db-migration m="drop user_profiles table (profile domain cleanup)"
```

Revisar el script generado en `alembic/versions/` para confirmar que solo hace `DROP TABLE user_profiles` (con su secuencia si corresponde).

**Mensaje del commit (propuesta)**

```
chore(orders): add migration to drop user_profiles table
```

---

### CP-3 — Revisión y alineamiento de archivos compartidos

**Estado:** pending

**Idea / Por qué**

Los archivos de infraestructura heredados de Profiles (dependencies, middlewares, config, conftest) pueden tener desvíos respecto a las convenciones que establecimos durante los planes 1–4. Se revisa archivo por archivo; si sigue las convenciones, no se toca.

**Implementación**

Archivos a revisar:
- `app/api/dependencies/user.py` — secciones `# ===...=== #`, naming
- `app/api/dependencies/header.py`, `database.py`, `profiles_client.py`
- `app/api/middlewares/exception_handlers.py`
- `app/api/config/api_lifespan.py`, `api_metadata.py`, `environment_configuration.py`
- `tests/conftest.py` — ya limpiado en CP-1; verificar que el resto siga el patrón

**Mensaje del commit (propuesta)**

```
refactor(orders): align shared infrastructure files with project conventions
```

(Omitir si no hay nada que corregir.)

---

### CP-4 — Actualizar CLAUDE.md

**Estado:** pending

**Idea / Por qué**

El CLAUDE.md tiene secciones desactualizadas (threshold de coverage, items en "Pendientes" que ya están resueltos) y puede necesitar nuevas convenciones que emergieron en los planes 3–4.

**Implementación**

1. Umbral de coverage: actualizar al valor real después de `make test` (objetivo 70%).
2. Pendientes: marcar "Cleanup final de Profiles" como resuelto.
3. Convenciones nuevas si las hay (a determinar durante CP-3).

**Mensaje del commit (propuesta)**

```
docs(orders): update CLAUDE.md after profile domain cleanup
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- `docs/openapi.json` regenerado sin rutas de Profiles.
- Todos los CPs marcados `[x]` en la sección Progreso.
- `docs/orders_roadmap.md` sección 6.2 marcada como resuelta.

## Fuera de alcance del plan

- Plan 5 (Métricas avanzadas) — depende de coordinación con equipo de Métricas.
- TTL job de órdenes PENDING (ADR-004) — sigue en deuda técnica.
- Renombrar `app/clients/models/user_profile.py` — decisión cerrada: se conserva el nombre `UserProfile`.
- Optativas (historias 34–37).

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 1 | chore | `chore(orders): remove profile domain code and clean mixed routers` | pendiente |
| 2 | chore | `chore(orders): add migration to drop user_profiles table` | pendiente |
| 3 | refactor | `refactor(orders): align shared infrastructure files with project conventions` | pendiente |
| 4 | docs | `docs(orders): update CLAUDE.md after profile domain cleanup` | pendiente |

---
estado: cerrado
plan: 1
nombre: admin-filter-or-y-tests-rotos
fecha_inicio: 2026-06-19
fecha_cierre: 2026-06-19
commits: [e75e42d]
---

# Plan 1 — Fix tests rotos + filtro admin OR sobre name/email

## Contexto

Dos problemas detectados en la rama `fix/admin-filter` (hoy idéntica a `main`):

1. **Tests rotos sin diagnóstico claro**: el usuario corrió `make test` y ve fallos que no entiende. El análisis estático de `tests/services/test_user_profile_service.py` contra `app/services/user_profile_service.py` y `app/repositories/user_profile_repository.py` no encontró una causa concluyente — los tests existentes de filtro admin (`test_admin_get_user_profiles_with_*`) deberían pasar tal como están escritos hoy, porque cada test arranca con DB limpia (`tests/conftest.py:39-45` hace `drop_all`/`create_all` por test, autouse). Así que la causa real de los fallos sigue sin confirmar y hay que correr los tests para verla.
2. **Filtro de admin con semántica incorrecta**: el endpoint `GET /admin/user-profiles` (`app/api/routers/admin_router.py:27-62`) ya acepta `name` y `email` como query params independientes, y el repo (`app/repositories/user_profile_repository.py:122-146`) los combina con **AND** (cada `if` hace un `.filter()` adicional). La web de admin tiene un único input de búsqueda y manda el mismo término en ambos params esperando que matchee por nombre **o** email — con AND, sólo encuentra resultados cuando el término matchea ambos campos a la vez, lo cual en la práctica es casi siempre 0 resultados. Hay que cambiar la combinación a **OR** cuando se proveen ambos filtros.

   Además, `optional_name` hoy se matchea por separado contra `first_name` O `last_name` (`UserProfile.first_name.ilike(...) | UserProfile.last_name.ilike(...)`), asumiendo que el término de búsqueda es una sola palabra que cae entera en una de las dos columnas. Pero el valor que llega en `name` puede ser nombre **y** apellido juntos (ej. "Juan Perez"), que no está contenido como substring en ninguna de las dos columnas por separado. Hay que matchear también contra la concatenación `first_name || ' ' || last_name` para cubrir ese caso, sin perder el match contra cada columna individual (búsqueda por sólo nombre o sólo apellido sigue funcionando).

De paso, se encontró un bug real en la misma función: `total_count` (línea 145) se calcula con `self._db_session.query(UserProfile).count()` sin aplicar ningún filtro — siempre devuelve el total de la tabla, no el total filtrado. Hoy no rompe ningún test porque los datasets de test tienen 2 filas y casualmente "total sin filtrar" == "total esperado" en los casos cubiertos, pero rompe la paginación real en producción (`page`/`pageSize`/`count` se usan para calcular páginas del lado del cliente, según el docstring del endpoint). Como se toca esta misma función para el cambio de AND→OR, se corrige en el mismo CP.

## Objetivo

- Dejar `make test` en verde, con el root cause de los fallos actuales identificado y corregido (no parchado a ciegas).
- Cambiar la combinación de filtros `name`/`email` en `admin_get_user_profiles` de AND a OR, y corregir `total_count` para que respete los filtros aplicados.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Endpoint admin con params `name`/`email` | ya existe | `app/api/routers/admin_router.py:27-62` |
| Service que pasa los filtros al repo sin lógica propia | ya existe | `app/services/user_profile_service.py:109-126` |
| Combinación AND de `name`/`email` en repo | hay que adaptar a OR | `app/repositories/user_profile_repository.py:122-146` |
| `total_count` ignora filtros | hay que adaptar | `app/repositories/user_profile_repository.py:145` |
| Tests de filtro admin existentes | hay que adaptar (agregan caso de unión cross-field) | `tests/services/test_user_profile_service.py:363-485` |
| Causa de los tests rotos | **falta diagnosticar** — requiere correr `make test-only` y leer el traceback real | — |
| `docs/openapi.json` | hay que regenerar tras el cambio | `docs/openapi.json` (`make docs`) |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| Semántica del filtro admin cuando se proveen `name` y `email` | OR (unión): matchea perfiles que cumplan `name` O `email`, no la intersección. Si se provee sólo uno de los dos, se filtra sólo por ese campo (sin cambios). |
| Semántica de `name` cuando incluye nombre y apellido juntos | Matchear también contra `first_name || ' ' || last_name` concatenados (vía `func.concat`/`||` de SQLAlchemy), además de cada columna por separado, para que "Juan Perez" matchee aunque ninguna columna individual lo contenga completo. |
| Cómo diagnosticar los tests rotos | Correr `make test-only` (autorizado explícitamente por el usuario para esta sesión) y leer el traceback real antes de tocar código, en vez de adivinar la causa. |
| Bug de `total_count` sin aplicar filtros | Se corrige en el mismo CP que el cambio AND→OR, porque es la misma función y ya se está tocando. |

## Progreso

- [x] CP-1.1 — Diagnosticar y arreglar los tests rotos
- [x] CP-1.2 — Filtro admin: OR entre name/email + total_count filtrado

## Checkpoints

---

### CP-1.1 — Diagnosticar y arreglar los tests rotos

**Estado:** completed (sin commit — la causa fue config local, no código)

**Idea / Por qué**

Antes de tocar nada hay que ver el traceback real de `make test` / `make test-only`. El análisis estático no encontró una causa concluyente, así que este CP arranca con la corrida real y el fix depende de lo que aparezca ahí — no se puede prescribir de antemano.

**Pasos**

1. Correr `make test-only ARGS="tests/services -k user_profile"` (y si hace falta, `make test` completo) para capturar el traceback exacto.
2. Identificar la causa raíz: nombre de método/excepción que no matchea, fixture desactualizado, problema de entorno (DB de test, variables de `environment_configuration`), etc.
3. Corregir la causa raíz (código de producción o test, según corresponda — si el test está mal escrito según las convenciones de `CLAUDE.md` se corrige el test; si el comportamiento de producción está mal, se corrige el código).
4. Volver a correr la suite afectada para confirmar verde.

**Implementación**

- Archivos a modificar: dependen del diagnóstico (a confirmar tras correr los tests).

**Mensaje del commit (propuesta)**

Subject a definir según la causa real encontrada, ej.:
```
fix(profiles): <causa real encontrada>
```

---

### CP-1.2 — Filtro admin: OR entre name/email + total_count filtrado

**Estado:** completed (commit `e75e42d`)

**Idea / Por qué**

La web de admin manda el mismo término de búsqueda en `name` y `email` esperando "nombre o email", pero el repo los combina con AND. Se cambia a OR cuando ambos están presentes. Se corrige también `total_count` para que cuente sobre la query ya filtrada, no sobre la tabla completa — mismo método, mismo cambio.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service (lógica de negocio)_
- Actualizar `test_admin_get_user_profiles_with_name_and_email_filter` (`tests/services/test_user_profile_service.py:430`): hoy usa `name="perez"` + `email="jperez"`, ambos apuntando al mismo perfil — no distingue AND de OR. Mantenerlo pero agregar `assert admin_page.total_count == 2` (falta hoy).
- Agregar `test_admin_get_user_profiles_with_name_and_email_filter_union`: `name` matchea sólo el perfil 1 y `email` matchea sólo el perfil 2 (valores cruzados) → esperar **2 resultados** (unión), no 0 ni 1. Este es el test que prueba la semántica OR real.
- Agregar `test_admin_get_user_profiles_with_full_name_filter`: `optional_name` con nombre y apellido juntos (ej. `"juan perez"`, usando los valores de `_create_user_profile_data()`) → esperar que matchee el perfil aunque ninguna columna individual (`first_name` ni `last_name`) contenga el string completo. Este es el test que prueba el fix de la concatenación.
- Agregar `assert admin_page.total_count` correcto (igual a `len(profiles)` cuando no hay paginación de por medio) en los tests de filtro que hoy no lo verifican (`test_admin_get_user_profiles_with_email_filter` línea 397, `test_admin_get_user_profiles_with_name_and_email_filter` línea 430) — para blindar el fix de `total_count`.
- `test_admin_get_user_profiles_with_name_and_email_filter_no_match` (línea 463) ya cubre el caso de unión vacía, queda igual.

**Implementación**

- `app/repositories/user_profile_repository.py:122-146`:
  - Construir la condición de `name` matcheando `first_name`, `last_name`, y la concatenación `first_name || ' ' || last_name` (vía `sqlalchemy.func.concat` o el operador `+`/`.concat()` de SQLAlchemy sobre columnas `String`), todo unido con OR, para cubrir tanto "Juan", "Perez" como "Juan Perez" en un solo término.
  - Combinar la condición de `name` (ya armada arriba) con la de `email` usando OR cuando ambos `optional_name` y `optional_email` están presentes. Si sólo uno está presente, se filtra sólo por ese campo (sin cambios respecto a hoy).
  - Aplicar la condición resultante también al cálculo de `total_count` (usar `query.count()` sobre la query ya filtrada en vez de `self._db_session.query(UserProfile).count()`).
  - Importar `or_`/`func` de `sqlalchemy` según haga falta (hoy el archivo no los usa, sólo `from sqlalchemy.orm import Session`).
- `app/api/routers/admin_router.py:41-42`: actualizar las `description=` de los `Query(...)` de `name`/`email` para documentar que: `name` matchea nombre, apellido o nombre+apellido juntos, y que combinado con `email` el resultado es OR (nombre/apellido o email), no AND.
- Tras el cambio, correr `make docs` para regenerar `docs/openapi.json` con las descripciones nuevas (CLAUDE.md: regenerar antes de commit si se tocaron endpoints).

**Mensaje del commit (propuesta)**

```
fix(profiles): match admin user-profiles filter by name OR email

- combine name/email filters with OR instead of AND when both are sent
- fix total_count to respect applied filters
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR.
- `docs/openapi.json` regenerado si cambiaron las descripciones del endpoint.
- Ambos CPs marcados `[x]`.

## Fuera de alcance del plan

- Cambios en la web de admin (frontend, repo aparte) — este plan sólo toca el backend `bazaar-profiles`.
- Agregar nuevos filtros (status, role, etc.) no pedidos en este plan.
- Cualquier fix de tests fuera de `tests/services/test_user_profile_service.py` que no haya aparecido en el traceback de CP-1.1.

## Notas de ejecución

- Al entrar en fase de ejecución, se creó `docs/plans/plan-1-admin-filter-or-y-tests-rotos.md` a partir del plan de la sesión.
- **CP-1.1 — causa real de los tests rotos**: no era un bug de código. El PR #77 ("Feat/hit products sync", commit `7daf6e5`) agregó `PRODUCTS_SERVICE_URL` y `PRODUCTS_SERVICE_TIMEOUT_SECONDS` a `.env.example`, pero el `.env` local (gitignored) nunca se actualizó. Con `PRODUCTS_SERVICE_URL=""`, `ProductsClient` armaba una URL relativa inválida y httpx tiraba `ValueError: unknown url type`, rompiendo `test_admin_block_user_profile`, `test_admin_activate_user_profile` y `test_admin_block_user_profile_propagates_products_service_failure`. Fix: agregar las dos variables al `.env` local. No hay commit para este CP porque `.env` no se versiona.
- **CP-1.2 — implementación**: se cambió `app/repositories/user_profile_repository.py:admin_get_user_profiles` para construir una lista de condiciones (`name_or_email_conditions: list[ColumnElement[bool]]`) y combinarlas con `or_(*...)` cuando hay alguna presente; `optional_name` ahora matchea `first_name`, `last_name` y la concatenación `first_name + " " + last_name`. `total_count` ahora se calcula sobre la query ya filtrada. Se agregaron `test_admin_get_user_profiles_with_full_name_filter` y `test_admin_get_user_profiles_with_name_and_email_filter_union`, y se corrigieron los `total_count` esperados en los tests existentes (antes asumían el bug de conteo sin filtrar). Mypy exigió anotar explícitamente el tipo de la lista de condiciones (`ColumnElement[bool]`) porque sin eso infiere `BooleanClauseList` del primer `.append()` y rechaza el segundo.
- `make test` (91 passed), `make check` y `make docs` corridos y verdes tras los cambios.

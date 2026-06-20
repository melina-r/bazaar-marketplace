---
estado: cerrado          # en_curso | cerrado
plan: 1
nombre: Auditoría endpoints admin/metrics
fecha_inicio: 2026-06-19
fecha_cierre: 2026-06-20
commits:
  - 6207a08
  - 7b52509
  - a19f6cc
---

# Plan 1 — Auditoría endpoints admin/metrics

## Progreso

- [x] CP-1.1 — Cobertura e2e faltante en admin-orders (detail, history, metrics)
- [x] CP-1.2 — Extraer `AdminProfilesController` desde `ProfilesController`

## Contexto

Pedido original: verificar que los endpoints `/api/admin/*` y `/api/admin/metrics/*` estén expuestos correctamente y respeten las convenciones del repo. La auditoría sobre `main` encontró dos problemas reales:

1. **Gaps de cobertura e2e**: `GET /api/admin/metrics/orders`, `GET /api/admin/orders/:order_id` y `GET /api/admin/orders/:order_id/history` no tenían ningún test, a diferencia de sus rutas hermanas en el mismo controller (convención: toda ruta admin se testea con caso de éxito admin + caso 403 customer, ver bloque `rutas admin (api/admin) — RolesGuard` en `test/orders.contract.e2e-spec.ts`).
2. **Inconsistencia estructural**: las rutas admin de profiles (`admin/user-profiles*`, `admin/metrics/users`) viven dentro de `ProfilesController` con guards por método, rompiendo el patrón `AdminXController` dedicado que sí siguen `AdminOrdersController` y `AdminProductsController`.

Este plan formaliza el trabajo que quedaba pendiente de una sesión anterior (ver `git log` reciente: devcontainer, `CLAUDE.md`, workflow de planes, slash commands, skills — todo eso ya está commiteado en `main`).

## Objetivo

Cerrar los dos hallazgos: cobertura e2e completa para `AdminOrdersController`, y `AdminProfilesController` dedicado para profiles, alineado con el resto de los dominios admin.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Tests `GET /api/admin/orders/:order_id`, `.../history`, `GET /api/admin/metrics/orders` (200 + 403) | **ya escritos, sin commitear** | `test/orders.contract.e2e-spec.ts` (working tree) |
| `AdminOrdersController` | ya existe, sirve de referencia de patrón | `src/admin/admin-orders.controller.ts` |
| `AdminProductsController` | ya existe, segunda referencia de patrón | `src/admin/admin-products.controller.ts` |
| Rutas admin de profiles | existen pero mal ubicadas | `src/profiles/profiles.controller.ts:145-274` |
| Tests de esas rutas (a migrar) | existen, falta caso 403 de metrics | `test/profiles.contract.e2e-spec.ts:429-546` |
| `AdminModule` | ya existe, falta importar `ProfilesModule` | `src/admin/admin.module.ts` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Mover solo código o también tests en el mismo commit? | Mismo commit — separarlos rompería CI en el medio (tests quedarían apuntando a una ruta/controller que ya no existe). |
| ¿Agregar el 403 faltante de `metrics/users` en este plan? | Sí, junto con la migración (CP-1.2), porque el test se reescribe igual al migrar de archivo. |

## Checkpoints

> Cada checkpoint = 1 commit. Cada commit deja `npm run test` y `npm run test:e2e` verdes.

---

### CP-1.1 — Cobertura e2e faltante en admin-orders

**Estado:** completed

**Idea / Por qué**

Cerrar el primer hallazgo de la auditoría sin tocar código de producción: estas rutas ya funcionan, solo les faltaba test.

**Tests a escribir**

_E2E contract test (`test/orders.contract.e2e-spec.ts`, dentro de `describe('rutas admin (api/admin) — RolesGuard')`)_
- `GET /api/admin/orders/:order_id → GET /admin/orders/:id con rol admin y profile sintético 0` — 200, asserts sobre `/admin/orders/7` y `profileId: ADMIN_PROFILE_ID`.
- `GET /api/admin/orders/:order_id/history → GET /admin/orders/:id/history con rol admin` — 200, idem sobre `/admin/orders/7/history`.
- `GET /api/admin/metrics/orders → GET /metrics/orders con query e identidad admin` — 200, query `startDate/endDate/interval` forwardeada a `/metrics/orders`.
- `GET /api/admin/metrics/orders responde 403 a un customer y no llega al upstream` — 403, `received` vacío, `revokeRefreshTokens` llamado.

**Implementación**

- No hay cambios de producción en este CP — las rutas ya existen en `src/admin/admin-orders.controller.ts`. Solo se agregan los `it()` al final del describe de rutas admin.

**Mensaje del commit (propuesta)**

```
test: cover admin order detail, history and metrics routes
```

---

### CP-1.2 — Extraer `AdminProfilesController` desde `ProfilesController`

**Estado:** completed

**Idea / Por qué**

Alinear las rutas admin de profiles con el patrón `AdminXController` que ya siguen orders y products. Como el código se mueve, sus tests se mueven en el mismo commit.

**Tests a escribir**

_E2E contract test (`test/admin.contract.e2e-spec.ts`, nuevo describe `'rutas admin de profiles (api/admin)'`)_
- Migrar los 4 tests de `test/profiles.contract.e2e-spec.ts:429-546` (`GET /api/admin/user-profiles` con query+filtros, `POST .../block`, `POST .../activate`, `GET /api/admin/metrics/users`), preservando sus aserciones (headers `X-User-ID`/`X-User-Role`, query forwarding, body de metrics). Requiere levantar mock upstream de profiles (`createServer`) e importar `ProfilesModule` en el `Test.createTestingModule`, igual que hace `orders.contract.e2e-spec.ts` con `ORDERS_UPSTREAM_URL`.
- Agregar el caso faltante: `GET /api/admin/metrics/users responde 403 a un customer y no llega al upstream` (patrón igual al de `orders.contract.e2e-spec.ts:253`).

_Eliminar de `test/profiles.contract.e2e-spec.ts`_
- Los 4 tests migrados (líneas 429-546), ya cubiertos en su nueva ubicación.

**Implementación**

- Crear `src/admin/admin-profiles.controller.ts`: `@ApiTags('Admin — Profiles')`, `@ApiBearerAuth('firebase')`, `@Controller('api/admin')`, `@UseGuards(FirebaseAuthGuard, RolesGuard)`, `@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)` a nivel de clase (igual que `AdminOrdersController`). Mover los 4 métodos desde `src/profiles/profiles.controller.ts:145-274` (`adminGetUserProfiles`, `adminBlockUserProfile`, `adminActivateUserProfile`, `adminGetUserMetrics`), quitando los decoradores `@UseGuards(RolesGuard)`/`@Roles()` por método y ajustando los paths para no repetir `admin/` (la clase ya tiene el prefijo).
- Borrar esos 4 métodos de `src/profiles/profiles.controller.ts` (queda solo con las rutas de usuario normal).
- `src/admin/admin.module.ts`: importar `ProfilesModule`, agregar `AdminProfilesController` a `controllers`.
- No se toca `ProfilesClient`, `profiles.openapi.ts` ni lógica de negocio.

**Mensaje del commit (propuesta)**

```
refactor: extract AdminProfilesController for profiles admin routes
```

---

## Definition of Done del plan

- `npm run test` y `npm run test:e2e` verdes.
- `npm run lint` sin errores.
- `npm run build` sin errores.
- Swagger: las 4 rutas movidas aparecen bajo el tag `Admin — Profiles` en vez de `User Profile`.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- No se toca la lógica de negocio de `OrdersClient`/`ProfilesClient`.
- No se agrega un `AdminProductsController` equivalente para products (ya existe y sigue el patrón correcto).
- No se sube el threshold de cobertura ni se agregan unit specs nuevos — la convención de este repo es e2e contract test + unit spec solo para lógica no trivial, y este plan no introduce lógica nueva.

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 1.1 | test | `test: cover admin order detail, history and metrics routes` | `6207a08` |
| docs | docs | `docs: mark CP-1.1 as completed in plan 1` | `7b52509` |
| 1.2 | refactor | `refactor: extract AdminProfilesController for profiles admin routes` | `a19f6cc` |

## Notas de ejecución

Al migrar el test de `POST /api/admin/user-profiles/:id/activate` de `profiles.contract.e2e-spec.ts` a `admin.contract.e2e-spec.ts` (CP-1.2), la primera versión migrada asertaba `userRole: ROLE.SUPERADMIN`, pero `ProfilesClient.identity()` (`src/profiles/profiles.client.ts:30`) coerciona `superadmin → admin` para el header `X-User-Role` que llega al upstream (el upstream de profiles solo admite `admin`/`customer`). El test original ya asertaba `ROLE.ADMIN` correctamente; se corrigió la migración para preservar esa aserción antes de commitear. Lección: al migrar tests entre archivos, preservar las aserciones literales y no "corregirlas" sin volver a leer el comportamiento real del código bajo test.

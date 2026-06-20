---
estado: cerrado          # en_curso | cerrado
plan: 2
nombre: Chequeo de usuario bloqueado en rutas seguras + invalidación inmediata de cache
fecha_inicio: 2026-06-20
fecha_cierre: 2026-06-20
commits:
  - 8e749ca
  - 649ac57
  - 28e9951
---

# Plan 2 — Chequeo de usuario bloqueado en rutas seguras + invalidación inmediata de cache

## Progreso

- [x] CP-2.1 — Introducir `ProfileIdentityCache` y migrar `ProfileResolverGuard`
- [x] CP-2.2 — Cerrar gaps de `isBlocked` en `getUserProfileById` y `updateUserProfileById`
- [x] CP-2.3 — Invalidar el cache de identidad al bloquear/activar un perfil

## Contexto

`bazaar-profiles` devuelve `isBlocked: boolean` en el perfil de cada usuario. El gateway es quien decide rechazar a un usuario bloqueado (el upstream no documenta un 401 propio en su OpenAPI spec) — la lógica vive en `ProfilesClient.requireMyUserProfile()` (`src/profiles/profiles.client.ts:55-69`), que lanza `UnauthorizedException('User profile is blocked')` si `isBlocked === true`.

Esa función es invocada por `ProfileResolverGuard` (`src/profiles/profile-resolver.guard.ts`), que protege hoy `OrdersController`, `FulfillmentsController`, `CartsController`, `WishlistsController`, `CustomerReviewsController`, `CustomerSellerReviewsController` y `SellerProductsController`. La auditoría sobre este flujo encontró dos problemas reales:

1. **Bug de frescura (motivo principal de este plan)**: `ProfileResolverGuard` cachea `uid → profileId` (TTL default 1h, `PROFILE_CACHE_TTL_MS`, cache registrado en `src/profiles/profiles.module.ts`). En un **cache hit** el guard devuelve `true` sin volver a llamar `requireMyUserProfile()` — nunca vuelve a chequear `isBlocked`. Si un admin bloquea a un usuario que ya tiene su `profileId` cacheado, ese usuario sigue operando (orders, carts, wishlists, reviews, seller-products) hasta que el cache expire (hasta 1h).
2. **Gaps de cobertura**: `ProfilesController` (`src/profiles/profiles.controller.ts`) tiene `getUserProfileById` y `updateUserProfileById` con solo `FirebaseAuthGuard` (sin `ProfileResolverGuard`) — un usuario bloqueado puede ver/editar perfiles vía estas rutas sin restricción. `getMyUserProfile` y `createUserProfile` no tienen este gap (el primero ya llama `requireMyUserProfile` directo y siempre fresco; el segundo no debe chequear porque el usuario aún no tiene perfil).

## Objetivo

Que un bloqueo de perfil (`POST /api/admin/user-profiles/:id/block`) sea efectivo desde el próximo request del usuario afectado, sin esperar al TTL del cache de identidad, y que todas las rutas autenticadas no-admin que hoy carecen del chequeo de `isBlocked` lo tengan.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| Chequeo de `isBlocked` | ya existe, pero bypaseado en cache hit | `src/profiles/profiles.client.ts:55-69`, `src/profiles/profile-resolver.guard.ts` |
| Cache `uid → profileId` | ya existe, sin invalidación externa | `src/profiles/profile-resolver.guard.ts`, `src/profiles/profiles.module.ts` (`CacheModule.registerAsync`) |
| `getUserProfileById`/`updateUserProfileById` sin chequeo de bloqueado | gap confirmado | `src/profiles/profiles.controller.ts` |
| `AdminProfilesController.adminBlockUserProfile`/`adminActivateUserProfile` | ya existen, sin tocar cache | `src/admin/admin-profiles.controller.ts` |
| `AdminModule` importa `ProfilesModule` | ya existe, no requiere cambios | `src/admin/admin.module.ts` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Qué rutas cubre el chequeo de bloqueado? | Todas las autenticadas no-admin sin chequeo hoy (`getUserProfileById`, `updateUserProfileById`). Rutas admin quedan fuera — los admins usan profile sintético `0`, no tienen perfil bloqueable. |
| ¿Cómo resolver la frescura del cache? | Invalidar en el momento exacto del block/activate (índice reverso `profileId → uid` en el mismo store), no acortar el TTL ni eliminar el cache. |
| ¿Cómo mapear `profileId → uid` al bloquear, si el endpoint solo recibe `profileId`? | Índice reverso poblado cada vez que se cachea un perfil (`ProfileIdentityCache.setProfileId`), no una llamada extra al upstream (evita la ambigüedad `PublicUserProfileResponseDto` vs `FullDataUserProfileResponseDto` sobre si trae `userId`). |
| ¿Hace falta releer `PROFILE_CACHE_TTL_MS` en el nuevo provider? | No — `cache.set(key, value)` sin tercer argumento ya usa el TTL default configurado una sola vez en `CacheModule.registerAsync`. |

## Checkpoints

> Cada checkpoint = 1 commit. Cada commit deja `npm run test` y `npm run test:e2e` verdes.

---

### CP-2.1 — Introducir `ProfileIdentityCache` y migrar `ProfileResolverGuard`

**Estado:** completed

**Idea / Por qué**

Aislar el acceso a `CACHE_MANAGER` (hoy repartido directo en el guard) detrás de un provider dedicado, antes de tocar el flujo de block/activate. Deja un commit chico y verificable: el comportamiento observable del guard no cambia, solo cambia quién posee el acceso al cache. Habilita CP-2.3 sin lógica nueva no trivial en ese momento.

**Tests a escribir**

_Unit spec nuevo (`src/profiles/profile-identity.cache.spec.ts`)_
- `getProfileId` devuelve `undefined` en cache miss.
- `getProfileId` devuelve el valor cacheado en cache hit.
- `setProfileId` escribe forward (`uid -> profileId`) Y reverse (`profile:<id> -> uid`).
- `evictByProfileId` no llama `cache.del` cuando no hay `uid` en el reverso (no-op).
- `evictByProfileId` borra forward y reverse cuando el reverso tiene un `uid` mapeado.

_Unit spec a actualizar (`src/profiles/profile-resolver.guard.spec.ts`)_
- Reemplazar el mock de `Cache` por un mock de `ProfileIdentityCache` (`getProfileId`/`setProfileId`); mismas aserciones de comportamiento (cache hit no llama a `requireMyUserProfile`; cache miss llama, cachea vía `setProfileId('firebase-uid', 7)` y setea `req.profileId`; error se propaga).

**Implementación**

- Crear `src/profiles/profile-identity.cache.ts`: clase `ProfileIdentityCache` con `getProfileId`, `setProfileId`, `evictByProfileId` y el helper privado `reverseKey`. Constructor inyecta `@Inject(CACHE_MANAGER) cache: Cache`. No depende de `ConfigService` (ver decisión cerrada sobre TTL).
- Modificar `src/profiles/profile-resolver.guard.ts`: quitar `@Inject(CACHE_MANAGER)`/`Cache`; inyectar `ProfileIdentityCache`; reemplazar `cache.get(uid)`/`cache.set(uid, data.id)` por `profileCache.getProfileId(uid)`/`profileCache.setProfileId(uid, data.id)`. Resto de la lógica sin cambios.
- Modificar `src/profiles/profiles.module.ts`: agregar `ProfileIdentityCache` a `providers` y `exports`.

**Mensaje del commit (propuesta)**

```
refactor: encapsulate profile id cache access in ProfileIdentityCache
```

---

### CP-2.2 — Cerrar gaps de `isBlocked` en `getUserProfileById` y `updateUserProfileById`

**Estado:** completed

**Idea / Por qué**

Cierra los dos únicos gaps de scope: estas rutas hoy solo tienen `FirebaseAuthGuard`, sin chequear si el caller está bloqueado. Agregar `ProfileResolverGuard` a nivel de método (no de clase) preserva `createUserProfile` exento (el usuario aún no tiene perfil) y `getMyUserProfile` sin cambios (ya es siempre fresco).

**Tests a escribir**

_E2E contract test (`test/profiles.contract.e2e-spec.ts`)_
- `GET /api/user-profiles/:id` responde 401 cuando el perfil del caller (`req.user.uid`, vía `GET /user-profiles/me` mockeado con `isBlocked: true`) está bloqueado.
- `PUT /api/user-profiles/:id` responde 401 en las mismas condiciones.
- Los casos 200 existentes de `GET`/`PUT /api/user-profiles/:id` siguen pasando sin modificación (no-regresión).
- `POST /api/user-profiles` (creación) sigue funcionando sin el guard (no-regresión).

**Implementación**

- Modificar `src/profiles/profiles.controller.ts`: importar `ProfileResolverGuard`; agregar `@UseGuards(ProfileResolverGuard)` a nivel de método en `getUserProfileById` y `updateUserProfileById`. Sin cambios en `createUserProfile` ni `getMyUserProfile`.

**Mensaje del commit (propuesta)**

```
fix: enforce isBlocked check on getUserProfileById and updateUserProfileById
```

---

### CP-2.3 — Invalidar el cache de identidad al bloquear/activar un perfil

**Estado:** completed

**Idea / Por qué**

Cierra el bug central del plan: con `ProfileIdentityCache.evictByProfileId` ya disponible (CP-2.1) y `GET /api/user-profiles/:id` ya protegida (CP-2.2), conectar la invalidación a `adminBlockUserProfile`/`adminActivateUserProfile` hace que un bloqueo sea efectivo desde el próximo request del usuario afectado, sin esperar al TTL.

**Tests a escribir**

_E2E contract test nuevo (`test/profile-block-cache.contract.e2e-spec.ts`, levanta `AdminModule` + `ProfilesModule` con mock upstream mutable)_
- Test central: usuario hace `GET /api/user-profiles/:id` → 200, cachea. Admin bloquea ese `profileId` vía `POST /api/admin/user-profiles/:id/block` → 204. El mismo usuario repite el primer request → 401 inmediato, sin esperar TTL ni usar fake timers.
- Complementario: dos requests sin block de por medio solo generan una llamada al upstream (confirma que el cacheo normal sigue funcionando).
- Complementario: `activate` sobre un perfil nunca cacheado no rompe nada (204, sin llamadas extra al evict).

**Implementación**

- Modificar `src/admin/admin-profiles.controller.ts`: inyectar `ProfileIdentityCache`; en `adminBlockUserProfile` y `adminActivateUserProfile`, llamar `await this.profileCache.evictByProfileId(user_profile_id)` después de que el upstream confirme el 204, antes del `return`.
- No se toca `AdminModule` (ya importa `ProfilesModule`, que exporta `ProfileIdentityCache` desde CP-2.1).

**Mensaje del commit (propuesta)**

```
fix: invalidate cached profile id when an admin blocks or activates it
```

---

## Definition of Done del plan

- `npm run test` y `npm run test:e2e` verdes.
- `npm run lint` sin errores.
- `npm run build` sin errores.
- El test central de CP-2.3 (cache hit → block → mismo request → 401 sin esperar TTL) pasa de forma determinística.
- `ProfileResolverGuard` y `AdminProfilesController` ya no acceden a `CACHE_MANAGER` directamente — todo pasa por `ProfileIdentityCache`.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- Rutas admin (no tienen perfil bloqueable).
- Cambiar el TTL del cache o eliminarlo.
- Mecanismo de invalidación genérico por `uid` sin caso de uso real hoy (`evictByUid`).
- Cualquier cambio en el contrato HTTP de `bazaar-profiles` — la decisión de rechazar bloqueados sigue siendo exclusiva del gateway.

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 2.1 | refactor | `refactor: encapsulate profile id cache access in ProfileIdentityCache` | `8e749ca` |
| 2.2 | fix | `fix: enforce isBlocked check on getUserProfileById and updateUserProfileById` | `649ac57` |
| 2.3 | fix | `fix: invalidate cached profile id when an admin blocks or activates it` | `28e9951` |

## Notas de ejecución

- **CP-2.2**: agregar `ProfileResolverGuard` a `getUserProfileById` rompió la aserción `received.toHaveLength(1)` del test existente de `GET /api/user-profiles/:id` (ahora hay 2 llamadas al upstream: `/user-profiles/me` del guard + `/user-profiles/:id` de la ruta). Se corrigió el test para buscar la llamada relevante en vez de asumir longitud 1, en lugar de tocar producción.
- **CP-2.3**: el cache de `ProfileIdentityCache` persiste durante toda la vida del `app` de test (un solo `beforeAll` para todo el archivo). El primer borrador del e2e dedicado usaba el mismo `uid`/`profileId` en los 3 tests, lo que generaba acoplamiento entre tests — el segundo test pasaba "por accidente" porque el `block` del primer test ya había evict-eado el cache, no por su propia lógica. Se corrigió dándole a cada test su propio `uid` derivado (`callerProfileId`), haciendo cada test independiente del orden de ejecución. Se verificó manualmente (comentando la línea `evictByProfileId` y restaurándola) que el test central falla sin el fix y pasa con él — confirma que el test ejercita el bug real, no que "compila nomás".

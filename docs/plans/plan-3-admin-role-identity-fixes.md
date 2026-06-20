---
estado: cerrado          # en_curso | cerrado
plan: 3
nombre: ADMIN en rutas customer-only, JWT realmente opcional, profileId sintético solo SUPERADMIN, identity() consistente
fecha_inicio: 2026-06-20
fecha_cierre: 2026-06-20
commits:
  - 3f3505e
  - 992b367
  - 434f2c1
  - c392304
  - fd28724
  - d2dcef5
---

# Plan 3 — ADMIN en rutas customer-only, JWT realmente opcional, profileId sintético solo para SUPERADMIN, identity() consistente

## Progreso

- [x] CP-3.1 — `ProfileResolverGuard` distingue SUPERADMIN (no intenta resolver perfil)
- [x] CP-3.2 — Permitir ADMIN en carts/wishlists/reviews (sin SUPERADMIN)
- [x] CP-3.3 — `AdminProductsController` y `AdminProductsInternalController`: profileId real para ADMIN, sintético solo para SUPERADMIN
- [x] CP-3.4 — `AdminOrdersController`: mismo fix, restructuración de test distinta
- [x] CP-3.5 — Unificar `identity()` en `CartsClient`, `WishlistsClient`, `ReviewsClient`
- [x] CP-3.6 — `resolveIdentity` realmente opcional en el catálogo público

## Contexto

Una auditoría de identidad/roles encontró 4 problemas reales en cómo el gateway maneja roles y `profileId`:

1. **Rutas hoy solo-customer no dejan entrar a ADMIN.** `CartsController`, `WishlistsController`, `CustomerReviewsController` y `CustomerSellerReviewsController` tienen `@Roles(ROLE.CUSTOMER)` puro — un ADMIN no puede operar carrito/wishlist/reviews (por ejemplo, para soporte). El pedido es habilitar ADMIN, **sin** habilitar SUPERADMIN.
2. **El JWT "opcional" del catálogo público no es opcional de verdad.** `PublicProductsController.resolveIdentity()` (`src/products/public-products.controller.ts:36-52`) trata como anónimo solo la ausencia de header. Si el token es inválido/expiró, o si el usuario está bloqueado / no tiene perfil, el error se propaga y rompe TODA la request — un endpoint público termina respondiendo error en vez de servir el catálogo en modo anónimo. No hay tests e2e de `GET /api/catalog` (ni del camino feliz).
3. **El profileId sintético `0` se inyecta para ADMIN y SUPERADMIN por igual.** `AdminOrdersController`, `AdminProductsController` y `AdminProductsInternalController` usan una constante local (mismo valor `0`, tres nombres distintos) para TODO admin, sin distinguir rol. Pero un ADMIN sí tiene fila real en `bazaar-profiles` — solo SUPERADMIN no la tiene. Hoy se pierde esa distinción y siempre se manda `0`, incluso para ADMIN.
4. **`identity()` inconsistente entre clients.** `OrdersClient`, `ProductsClient` y `ProfilesClient` coercionan `role === SUPERADMIN → ADMIN` antes de armar `X-User-Role` (los upstreams no conocen `superadmin`). `CartsClient`, `WishlistsClient` y `ReviewsClient` no lo hacen — hoy es inofensivo porque `RolesGuard` nunca deja pasar a un superadmin hasta esos tres clients, pero es una inconsistencia real que debe corregirse para que los 6 clients se comporten igual.

Los puntos 1 y 3 están relacionados: una vez que ADMIN puede operar como un customer (con perfil real), la misma idea aplica a las rutas admin existentes — ADMIN debería resolver su perfil real ahí también, no usar el sintético.

## Objetivo

Que ADMIN pueda operar como customer en carts/wishlists/reviews (sin SUPERADMIN), que las rutas admin de orders/products usen el perfil real de ADMIN y el sintético solo para SUPERADMIN, que los 6 `*Client` coerciónen `superadmin → admin` de forma consistente, y que el catálogo público nunca rompa por un JWT inválido o un usuario bloqueado.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `@Roles(ROLE.CUSTOMER)` puro en 4 controllers | confirmado, sin ADMIN | `carts.controller.ts:34`, `wishlists.controller.ts:32`, `customer-reviews.controller.ts:27`, `customer-seller-reviews.controller.ts:27` |
| `resolveIdentity` rompe ante JWT inválido / perfil bloqueado | confirmado, sin try/catch | `src/products/public-products.controller.ts:36-52` |
| 3 constantes sintéticas duplicadas, sin distinguir ADMIN/SUPERADMIN | confirmado | `admin-orders.controller.ts:45`, `admin-products.controller.ts:43`, `admin-products-internal.controller.ts:21` |
| `ProfileResolverGuard` no distingue SUPERADMIN | confirmado | `src/profiles/profile-resolver.guard.ts` |
| `identity()` sin coerción superadmin→admin | confirmado en 3/6 clients | `carts.client.ts`, `wishlists.client.ts`, `reviews.client.ts` |
| Gotcha de test en `products.contract.e2e-spec.ts` (puerto muerto en describe admin) | confirmado | describe `'...admin (e2e contrato RolesGuard)'` |
| Gotcha de test en `orders.contract.e2e-spec.ts` (ProfileResolverGuard mockeado globalmente, fuerza profileId=42) | confirmado | módulo compartido del archivo, `.overrideGuard(ProfileResolverGuard)` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| ¿Dónde vive la constante sintética compartida? | `SUPERADMIN_SYNTHETIC_PROFILE_ID` exportada desde `src/profiles/profile-resolver.guard.ts` (dueño semántico del concepto), no en `src/auth/roles.ts`. |
| ¿`WishlistsClient.identity()` sigue lanzando si falta `role`? | No — `role` deja de ser obligatorio (pasa a `Role \| undefined`, default `customer`), igual que los otros 5 clients. Se conserva la validación de `userId`/`profileId` faltantes. |
| ¿Se cubre el punto 1 con un `test/carts.contract.e2e-spec.ts` nuevo? | No — no existe hoy y no se abre un archivo nuevo solo para esto; alcanza con los specs existentes de wishlists/reviews + el contrato genérico de `RolesGuard`. |
| Orden de los 6 CPs | CP-3.1 (guard) antes que CP-3.3/3.4 (dependencia real); el resto es independiente entre sí, orden elegido por afinidad de archivos tocados. |

## Checkpoints

> Cada checkpoint = 1 commit. Cada commit deja `npm run test` y `npm run test:e2e` verdes.

---

### CP-3.1 — `ProfileResolverGuard` distingue SUPERADMIN (no intenta resolver perfil)

**Estado:** completed

**Idea / Por qué**

Habilita CP-3.3/CP-3.4 sin romper nada — sin este cambio, agregar el guard a rutas admin rompería para cualquier SUPERADMIN (nunca tiene fila en bazaar-profiles, `requireMyUserProfile` lanzaría `UnauthorizedException('User profile not found')`).

**Tests a escribir**

_Unit spec (`src/profiles/profile-resolver.guard.spec.ts`)_
- `it('sets synthetic profileId and returns true for superadmin without calling profiles service')` — `req.user.role = ROLE.SUPERADMIN`; assert `profileCache.getProfileId` NO llamado, `profiles.requireMyUserProfile` NO llamado, `req.profileId === SUPERADMIN_SYNTHETIC_PROFILE_ID`, resultado `true`.
- Los 4 tests existentes no cambian.

**Implementación**

- `src/profiles/profile-resolver.guard.ts`: importar `ROLE` de `../auth/roles`; exportar `export const SUPERADMIN_SYNTHETIC_PROFILE_ID = 0;`; al inicio de `canActivate`, antes de tocar `profileCache`, agregar el short-circuit para `req.user?.role === ROLE.SUPERADMIN`.

**Mensaje del commit (propuesta)**

```
fix: let ProfileResolverGuard short-circuit for superadmin without a real profile
```

---

### CP-3.2 — Permitir ADMIN en carts/wishlists/reviews (sin SUPERADMIN)

**Estado:** completed

**Idea / Por qué**

ADMIN tiene perfil real en bazaar-profiles (a diferencia de SUPERADMIN), así que `ProfileResolverGuard` ya funciona sin cambios para ese caso — el único cambio necesario es ampliar la lista de roles permitidos.

**Tests a escribir**

_E2E contract test_
- `test/wishlist.contract.e2e-spec.ts`: `it('permite a un ADMIN operar su propia wishlist')` — rol ADMIN, perfil real mockeado → 200.
- `test/reviews.contract.e2e-spec.ts`: caso equivalente con rol ADMIN → 201.
- En ambos specs: no-regresión confirmando que SUPERADMIN sigue recibiendo 403.

**Implementación**

- `@Roles(ROLE.CUSTOMER)` → `@Roles(ROLE.CUSTOMER, ROLE.ADMIN)` en `carts.controller.ts:34`, `wishlists.controller.ts:32`, `customer-reviews.controller.ts:27`, `customer-seller-reviews.controller.ts:27`.
- Ajustar el texto de `@ApiForbiddenResponse` de clase en los 4 archivos (solo descripción).

**Mensaje del commit (propuesta)**

```
feat: allow ADMIN role on customer-only carts, wishlists and reviews endpoints
```

---

### CP-3.3 — `AdminProductsController` y `AdminProductsInternalController`: profileId real para ADMIN, sintético solo para SUPERADMIN

**Estado:** completed

**Idea / Por qué**

Cierra el punto central del plan para products: con CP-3.1 ya hecho, `ProfileResolverGuard` resuelve correctamente ambos casos (ADMIN → real, SUPERADMIN → sintético sin red).

**Tests a escribir**

_E2E contract test (`test/products.contract.e2e-spec.ts`)_
- Gotcha obligatorio: describe `'...admin (e2e contrato RolesGuard)'` usa un `Test.createTestingModule` propio con `PROFILES_UPSTREAM_URL: 'http://127.0.0.1:9'` (puerto muerto). Reemplazar por un mock real (`http.createServer`, patrón de `test/admin.contract.e2e-spec.ts`) respondiendo `GET /user-profiles/me` con perfil fijo (`id: 99`). Actualizar las 5 aserciones existentes de rol ADMIN que esperan `profileId: '0'` → `profileId: '99'`.
- Nuevo: `it('usa profileId sintético 0 cuando el rol es superadmin, sin llamar a bazaar-profiles')` — assert `profileId: '0'` en el upstream de products y 0 requests al mock de profiles.
- Nuevo (sin cobertura e2e previa): `AdminProductsInternalController.blockSeller`/`activateSeller` — caso ADMIN (profileId real) y caso SUPERADMIN (sintético).

**Implementación**

- En ambos archivos: eliminar la constante local `ADMIN_PRODUCTS_SYNTHETIC_PROFILE_ID` y su comentario; agregar `ProfileResolverGuard` al `@UseGuards(...)` (después de `RolesGuard`); cambiar tipo de `@Req() req` a `RequestWithProfile`; reemplazar el argumento `profileId` por `req.user!.role === ROLE.SUPERADMIN ? SUPERADMIN_SYNTHETIC_PROFILE_ID : req.profileId` (importado desde `../profiles/profile-resolver.guard`).
- `admin-products.controller.ts`: 4 sitios (`listAdminProducts`, `getAdminProductStatusHistory`, `getAdminProduct`, `updateAdminProduct`).
- `admin-products-internal.controller.ts`: 2 sitios (`blockSeller`, `activateSeller`).

**Mensaje del commit (propuesta)**

```
fix: use real profileId for ADMIN and synthetic profileId only for SUPERADMIN on products admin routes
```

---

### CP-3.4 — `AdminOrdersController`: mismo fix, restructuración de test distinta

**Estado:** completed

**Idea / Por qué**

Mismo patrón que CP-3.3, pero `test/orders.contract.e2e-spec.ts` tiene un único módulo compartido por todos sus describes, con `ProfileResolverGuard` mockeado globalmente (`profileId` forzado a `42` sin mirar rol) — no hay error de conexión, pero las aserciones de ADMIN se rompen y no hay forma de probar la distinción ADMIN-vs-SUPERADMIN mientras siga mockeado así.

**Tests a escribir**

_E2E contract test (`test/orders.contract.e2e-spec.ts`)_
- Extraer el describe `'rutas admin (api/admin) — RolesGuard'` a su propio `Test.createTestingModule`, sin `.overrideGuard(ProfileResolverGuard)`, con mock real de profiles upstream (mismo patrón que CP-3.3). El describe de customer/fulfillments sigue como está.
- Actualizar aserciones existentes de ADMIN (`profileId: '0'` → el id real del mock).
- Nuevo: SUPERADMIN → `profileId: '0'`, sin requests al mock de profiles, para `/api/admin/orders`, `/api/admin/metrics/orders`, `/api/admin/metrics/top-products`, `/api/admin/orders/:id`, `/api/admin/orders/:id/history`.

**Implementación**

- `src/admin/admin-orders.controller.ts`: mismo patrón de cambio que CP-3.3 (eliminar `ADMIN_ORDERS_SYNTHETIC_PROFILE_ID`, agregar `ProfileResolverGuard`, tipo `RequestWithProfile`, mismo ternario) en sus 5 métodos (`adminListOrders`, `getOrderMetrics`, `getTopSellingProducts`, `adminGetOrderHistory`, `adminGetOrderById`).

**Mensaje del commit (propuesta)**

```
fix: use real profileId for ADMIN and synthetic profileId only for SUPERADMIN on orders admin routes
```

---

### CP-3.5 — Unificar `identity()` en `CartsClient`, `WishlistsClient`, `ReviewsClient`

**Estado:** completed

**Idea / Por qué**

Deja los 6 clients consistentes con el patrón ya establecido en `orders.client.ts`/`products.client.ts`/`profiles.client.ts` (coerción `superadmin → admin`), aunque hoy no sea explotable en estos 3 (RolesGuard nunca deja pasar superadmin hasta ahí).

**Tests a escribir**

_Unit spec_
- Nuevo `src/carts/carts.client.spec.ts`: customer, admin, mapeo superadmin→admin, default sin rol (mismo patrón que `orders.client.spec.ts`).
- Nuevo `src/reviews/reviews.client.spec.ts`: mismos 4 casos.
- Actualizar `src/wishlists/wishlists.client.spec.ts`: agregar mapeo superadmin→admin y default sin lanzar cuando `role` es `undefined`; revisar que ningún test existente dependa del `BadRequestException` por `role` faltante.

**Implementación**

- `src/carts/carts.client.ts` y `src/reviews/reviews.client.ts`: reemplazar cuerpo de `identity()` por `const upstreamRole = role === ROLE.SUPERADMIN ? ROLE.ADMIN : (role ?? ROLE.CUSTOMER);`, importando `ROLE` como valor.
- `src/wishlists/wishlists.client.ts`: mismo reemplazo; `role` pasa a `Role | undefined` en `identity()` y en los 4 métodos públicos; quitar `role` de la validación de campos faltantes (conservar `userId`/`profileId`).

**Mensaje del commit (propuesta)**

```
fix: coerce superadmin to admin in CartsClient, WishlistsClient and ReviewsClient identity headers
```

---

### CP-3.6 — `resolveIdentity` realmente opcional en el catálogo público

**Estado:** completed

**Idea / Por qué**

`GET /api/catalog` es público — un JWT inválido/expirado o un usuario bloqueado no deberían tumbar la request, deberían degradar a anónimo. Hoy no hay ningún test e2e de este endpoint.

**Tests a escribir**

_E2E contract test (`test/products.contract.e2e-spec.ts`, nuevo describe)_
- 200 sin `Authorization` header.
- 200 con token inválido/expirado (antes rompía).
- 200 con perfil bloqueado (antes 401).
- 200 con perfil no encontrado/404 (antes 401).
- No-regresión: token y perfil válidos → identidad real resuelta y forwardeada.

**Implementación**

- `src/products/public-products.controller.ts:36-52`: envolver `verifyIdToken`/`requireMyUserProfile` en try/catch que devuelve `undefined` ante cualquier error; un Bearer vacío también devuelve `undefined` en vez de lanzar. Quitar el import de `UnauthorizedException` si queda sin uso.

**Mensaje del commit (propuesta)**

```
fix: treat invalid token or blocked profile as anonymous on the public catalog endpoint
```

---

## Definition of Done del plan

- `npm run test`, `npm run test:e2e`, `npm run lint`, `npm run build` verdes.
- Ningún cliente deja pasar `X-User-Role: superadmin` a un upstream.
- `ProfileResolverGuard` es la única fuente de `profileId` sintético; los 3 `Admin*Controller` ya no tienen constantes locales duplicadas.
- SUPERADMIN sigue sin poder operar carts/wishlists/reviews; ADMIN sí puede.
- `GET /api/catalog` nunca devuelve error por culpa de un JWT inválido o un perfil bloqueado.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- No se toca la lógica de negocio de ningún `*Client` más allá de `identity()`.
- No se agrega `ProfileResolverGuard` a `AdminController`/`AdminProfilesController`/`UpstreamHealthController` (no usan `profileId`).
- No se revisa si bazaar-profiles debería autocrear una fila para ADMIN — se asume que ya existe.

## Resumen de commits

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 3.1 | fix | `fix: let ProfileResolverGuard short-circuit for superadmin without a real profile` | `3f3505e` |
| 3.2 | feat | `feat: allow ADMIN role on customer-only carts, wishlists and reviews endpoints` | `992b367` |
| 3.3 | fix | `fix: use real profileId for ADMIN and synthetic profileId only for SUPERADMIN on products admin routes` | `434f2c1` |
| 3.4 | fix | `fix: use real profileId for ADMIN and synthetic profileId only for SUPERADMIN on orders admin routes` | `c392304` |
| 3.5 | fix | `fix: coerce superadmin to admin in CartsClient, WishlistsClient and ReviewsClient identity headers` | `fd28724` |
| 3.6 | fix | `fix: treat invalid token or blocked profile as anonymous on the public catalog endpoint` | `d2dcef5` |

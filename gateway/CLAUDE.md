# CLAUDE.md — API Gateway (Bazaar)

> Contexto y convenciones del Gateway. Pensado para que cualquier sesión nueva de Claude (o integrante humano) arranque con la información mínima sin tener que escarbar el repo. Mantener corto: lo que viva acá tiene que ser **no derivable** leyendo el código.

## Idioma y estilo de trabajo

- **Español por default** en conversación. Identificadores de código (clases, métodos, variables) y nombres de archivo `.ts` siempre en **inglés**.
- **Inglés obligatorio en commits**: subject y body siempre en inglés, imperativo presente (`add`, `fix`, `expose`), sin punto final.
- **Iterativo, no decidido**: ante una decisión de diseño no trivial, presentar opciones con tradeoffs y validar con el usuario antes de ejecutar.

## Qué es este repo

- API Gateway en **NestJS/TypeScript** (Node 20) para el marketplace Bazaar (TP de ISW2). Hace reverse proxy con identidad (Firebase) hacia los microservicios del bazar: `bazaar-orders`, `bazaar-profiles`, `bazaar-products` (todos en Python/FastAPI).
- Stack: NestJS 11, Axios (`@nestjs/axios`), Firebase Admin SDK, `@nestjs/swagger`, `@nestjs/throttler`, Jest + Supertest.
- Auth: el cliente manda `Authorization: Bearer <Firebase token>` al gateway; el gateway lo valida y reenvía a los upstreams como `Authorization: Bearer <Google ID token>` (ADC, sin `gcloud` en runtime) más los headers `X-User-ID` / `X-User-Profile-ID` / `X-User-Role`.
- Es infraestructura transversal: no implementa historias propias del [enunciado](docs/enunciado.md), pero sostiene el flujo de auth de todas las épicas — ver README.md (sección "Épicas del enunciado cubiertas").

## Comandos del día a día

- `npm run start:dev` — Nest con hot reload en `:8080`.
- `npm run test` — unit tests (Jest, `*.spec.ts` dentro de `src/`).
- `npm run test:e2e` — contract tests (`test/*.contract.e2e-spec.ts`), levantan un mock HTTP como upstream, no requieren backends reales.
- `npm run lint` — ESLint con `--fix`. `npm run format` — Prettier.
- `npm run build` — `nest build` a `dist/`.
- CI (`.github/workflows/test.yml`) corre `npm run test` y `npm run test:e2e` en cada push/PR a `main`; no corre `lint` como gate.

## Commits

- **Conventional commits**, validados por **pre-commit + `qoomon/git-conventional-commits`** (ver [.pre-commit-config.yaml](.pre-commit-config.yaml) y [git-conventional-commits.yaml](git-conventional-commits.yaml)) — no commitlint/husky.
- Tipos permitidos: `feat, fix, refactor, perf, style, test, build, ops, docs, chore, merge, revert`. Sin scopes obligatorios (el historial usa `feat: add fullfillments/me`, sin `feat(orders): ...`).
- **Commits pequeños y atómicos**: cada commit deja el repo en estado consistente (tests + build pasando) y toca una sola cosa. Si un cambio toca capas distintas (ej. controller + tests de otro archivo que dependen de ese controller), van en el mismo commit solo cuando separarlos rompería CI en el medio; en cualquier otro caso, separar.
- No usar `--no-verify` para saltear el hook de conventional commits.

## Workflow de planes

Trabajo de tamaño no trivial arranca con un archivo en `docs/plans/plan-<N>-<slug>.md`, basado en [docs/plans/_template.md](docs/plans/_template.md).

**Flujo estándar:**

1. **Exploración**: revisar el repo. *Siempre `git status` y `git diff` primero* — el working tree puede traer cambios uncommitted del usuario que entran como scope del plan.
2. **Diseño**: redactar el plan con checkpoints. Cada CP = 1 commit, con tests listados por capa (e2e contract test / unit spec — ver Testing más abajo).
3. **Iteración con el usuario**: presentar el plan, marcar lo opinable, **iterar antes de ejecutar**.
4. **Ejecución**: avanzar CP por CP. Mantener el estado sincronizado en la lista de Progreso (`[ ]` → `[x]`) y en la línea `**Estado:**` de cada CP.
5. **Cierre**: actualizar el frontmatter del plan (`estado: cerrado`, `fecha_cierre`, hashes), confirmar que todos los CPs están `[x]`, y distribuir lecciones: convenciones de código/workflow → este archivo (`CLAUDE.md`); setup/comandos → `README.md`.

## Convención de rutas/controllers

- **Cada feature es un módulo** (`src/<feature>/`) con `*.module.ts`, `*.controller.ts`, `*.client.ts`, `dto.ts` y `*.openapi.ts`.
- **`*.openapi.ts`**: mapping centralizado `{ method, path }` por operación hacia el upstream real (ver `BAZAAR_ORDERS_UPSTREAM`, `BAZAAR_PROFILES_UPSTREAM`). El controller nunca hardcodea el path del upstream — siempre pasa por esta constante via el `*Client`.
- **`*Client`**: wrappea `UpstreamHttpFactory` (`src/common/upstream/`), construye los headers de identidad (`X-User-ID`, `X-User-Profile-ID` si aplica, `X-User-Role`) y expone un método por operación.
- **Rutas admin van en un controller dedicado `AdminXController` dentro de `src/admin/`**, registrado en `AdminModule`, con `@Controller('api/admin')` y guards (`FirebaseAuthGuard`, `RolesGuard`) + `@Roles(ROLE.ADMIN, ROLE.SUPERADMIN)` **a nivel de clase** — nunca por método. Referencia: `AdminOrdersController`, `AdminProductsController`, `AdminProfilesController`. Cuando el upstream exige `X-User-Profile-ID` pero el admin no tiene fila en profiles, se usa un profile sintético `0` (ver comentario en cada `AdminXController`).
- Las rutas de usuario normal (no-admin) de cada dominio quedan en su propio controller (ej. `ProfilesController`, `OrdersController`), nunca mezcladas con rutas admin.

## Testing

- **E2E contract tests** en `test/*.contract.e2e-spec.ts`, uno por dominio. Levantan un mock upstream con `http.createServer` (no `nock`/`msw`), capturan los requests recibidos (método, url, headers de identidad, body) y los assertan contra lo que el gateway debería forwardear.
- **Toda ruta admin se testea con dos casos como mínimo**: éxito con rol `ADMIN`/`SUPERADMIN`, y 403 con rol `CUSTOMER` (verificando además que `revokeRefreshTokens` se llamó y que el request **no** llegó al upstream). Ver el bloque `rutas admin (api/admin) — RolesGuard` en `test/orders.contract.e2e-spec.ts` como referencia canónica.
- **Unit specs** (`src/**/*.spec.ts`) solo para lógica no trivial dentro de un archivo (ej. guards, clients con transformaciones de query/headers). No se duplican casos que ya cubre el e2e contract test del mismo endpoint.

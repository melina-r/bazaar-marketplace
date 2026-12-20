<!-- BEGIN:nextjs-agent-rules -->
 
# Next.js: ALWAYS read docs before coding
 
Before any Next.js work, find and read the relevant doc in `node_modules/next/dist/docs/`. Your training data is outdated — the docs are the source of truth.
 
<!-- END:nextjs-agent-rules -->

## Material UI y estilos (obligatorio para UI nueva)

- **Catálogo de componentes (fuente de verdad):** antes de inventar UI genérica, revisar **[Material UI — All components](https://mui.com/material-ui/all-components/)** (v7.x): ahí está el inventario oficial agrupado por **Inputs** (Button, Text Field, Select, Checkbox, …), **Data display** (Table, List, Chip, Tooltip, …), **Feedback** (Alert, Dialog, Snackbar, Progress, Skeleton, …), **Surfaces** (Card, Paper, App Bar, …), **Navigation** (Drawer, Tabs, Breadcrumbs, Menu, …), **Layout** (Stack, Grid, Container, Box, …) y **Utils** (Modal, Popover, Portal, Transitions, …). Para grids/tablas avanzados, fechas o charts evaluar **[MUI X](https://mui.com/x/)** aparte de `@mui/material`.
- **Instalación y APIs:** [Getting started](https://mui.com/material-ui/getting-started/installation/) y docs por componente desde el catálogo anterior. En este repo: dependencias `^7` (`@mui/material`, `@mui/material-nextjs`).
- **Theme:** `app/theme.ts` — ampliar con `createTheme` (paleta, `typography`, `components` overrides). No hardcodear paletas sueltas si ya existe token de theme.
- **Proveedores:** la app ya envuelve con `MuiProviders` (`app/mui-providers.tsx`): `AppRouterCacheProvider` + `ThemeProvider` + `CssBaseline`. **No anidar otro `ThemeProvider`** salvo tema scoped justificado.
- **Tailwind CSS v4:** utilidades vía `className` en **layouts y wrappers**. Con `enableCssLayer: false` (ver `styles/tailwind.css` y CONTRIBUTING), Emotion gana al preflight; **no** esperar que una clase en la raíz del mismo elemento que MUI pise los estilos del componente — usar `sx` / `slotProps` o un contenedor.
- **Prioridad de estilos en componentes MUI:** `sx` / `slotProps` / theme primero.
- **Storybook:** mismo `theme` que la app; preview con `StyledEngineProvider injectFirst`, `ThemeProvider`, `CssBaseline` e `app/globals.css`.

## MSW (mocks HTTP en stories)

- **Documentación oficial (MSW 2.x):** empezar por **[Quick start](https://mswjs.io/docs/quick-start)** (`http`, `HttpResponse`, handlers; integración Node vs navegador). Para profundizar: [interceptar peticiones](https://mswjs.io/docs/http/intercepting-requests), [mock de respuestas](https://mswjs.io/docs/http/mocking-responses/) (incluye errores y status HTTP) y [buenas prácticas](https://mswjs.io/docs/best-practices).
- **En este repo (Storybook):** handlers por historia vía [msw-storybook-addon](https://storybook.js.org/addons/msw-storybook-addon) (`parameters.msw.handlers`); `initialize()` + `mswLoader` en `.storybook/preview.tsx` y worker en `public/`. Detalle humano: [CONTRIBUTING.md](./CONTRIBUTING.md).

## Flujo de trabajo UI (backoffice)

**Orden por defecto** (TDD en Storybook) al implementar pantallas, flujos o componentes de dominio nuevos:

1. **Especificación**: intención, criterios de aceptación, endpoints o paths del API Gateway.
2. **Tests de interacción primero**: en las historias relevantes, escribir **`play`** con `storybook/test` (`expect`, `userEvent`, `canvas`) que definan el comportamiento esperado; deben pasar con `npm run test:storybook` antes de dar la UI por cerrada. **`npm run test:storybook:coverage`** debe cumplir **≥ 90 %** global (líneas, statements, funciones, branches) sobre el alcance definido en `vitest.config.ts` ([test coverage](https://storybook.js.org/docs/writing-tests/test-coverage)). Ver [CONTRIBUTING.md](./CONTRIBUTING.md).
3. **Stories + MSW + MUI**: cubrir estados (éxito, vacío, carga, errores HTTP, permisos si aplica) con handlers [msw-storybook-addon](https://storybook.js.org/addons/msw-storybook-addon) y componentes MUI al theme.
4. **Revisión humana**: Storybook (Interactions, estados, accesibilidad básica); **aceptar / pedir cambios / rechazar**.
5. **Integración en Next**: tras aceptación, `app/` y cliente al gateway; otros tests unitarios/integración cuando corresponda.

**Excepciones** (no exigir `play` + MSW como primer entregable): copy o estilos sin comportamiento nuevo, refactors sin cambio de contrato, tooling/config.

**Documentación detallada para personas:** [CONTRIBUTING.md](./CONTRIBUTING.md) — plantillas, revisión, MUI + Tailwind y límites del flujo.

## Datos remotos: TanStack Query y Zod

### TanStack Query (`@tanstack/react-query`)

- **Provider:** `AppQueryProvider` en `app/layout.tsx` (dentro de `MuiProviders`). Storybook usa `QueryClientProvider` en `.storybook/preview.tsx` con `makeStorybookQueryClient()` (`retry: false` en queries para plays deterministas).
- **Cliente HTTP al BFF (mismo origen):** `bffFetch` / `bffJson` en `app/lib/api/` — adjuntan Bearer Firebase cuando hay sesión y centralizan 401/403.
- **Listados (tablas directorio):** hooks finos (`useProducts`, `useUsers`) en `app/lib/query/use-admin-*-directory.ts` que delegan en `useAdminBffDirectoryListQuery` (`admin-bff-directory-list-query.ts`). Ahí vive el patrón común: `queryKey` (`adminQueryKeys` en `query-keys.ts`), `parse` del JSON, estado de tabla homogéneo.
- **Claves:** definir rutas BFF reutilizables en `app/lib/query/bff-paths.ts` y `adminQueryKeys` por recurso; **`queryKey` estable** (incluye path del endpoint si varía).
- **Mutaciones (cuando existan):** `useMutation` con `mutationFn` que use `bffFetch`/`bffJson`; tras éxito, **`queryClient.invalidateQueries`** con las mismas claves que el listado o detalle afectado (evitar estado duplicado a mano).

### Zod (`zod`)

- **JSON del gateway / BFF:** validar en runtime con Zod; **no** encadenar `typeof` campo a campo en parsers públicos.
- **Contrato estable (productos, usuarios):** `z.object({ ... })` con **un solo nombre por campo** en el JSON del gateway + `safeParse` y mapeo a tipos de dominio — ver `app/lib/products-gateway-response.ts` y `app/lib/users-gateway-response.ts`. Si el backend renombra algo, se actualiza el esquema (no se acumulan aliases).
- **Listados paginados:** tipo común `BffPaginatedList<TRow>` y `parseBffPaginatedList` en `app/lib/gateway/bff-paginated-list.ts` — envelope con **una sola clave de lista** (`listPropertyKey`: `users`, `products`, …) y metadatos **`total` / `page` / `pageSize`** (camelCase). El parse de cada **fila** es donde va Zod.
- **Strings opcionales normalizados:** `optionalTrimmed` en `app/lib/gateway/optional-string.ts` cuando haga falta pasar de `""` a `undefined`.
- **OpenAPI (source of truth):** generar types desde Swagger con `npm run codegen:openapi`. Output: `app/lib/gateway/openapi-types.ts` (archivo generado, **no editar a mano**).

### Resumen

| Capa | Qué usar |
|------|-----------|
| Fetch al Next `/api/...` | `bffFetch` / `bffJson` |
| Cache + estado async en cliente | TanStack Query (`useQuery` / `useMutation` + `queryKey`) |
| JSON entrante desconocido | Zod (`safeParse`) + tipos de dominio en `*-gateway-response.ts` |

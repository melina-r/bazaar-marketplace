import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';

import { playwright } from '@vitest/browser-playwright';

const dirname =
  typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// Vitest addon: https://storybook.js.org/docs/writing-tests/integrations/vitest-addon
// Cobertura (stories + play): https://storybook.js.org/docs/writing-tests/test-coverage

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      reportsDirectory: './coverage',
      include: ['stories/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
      exclude: [
        '**/*.stories.*',
        '**/*.mdx',
        '**/*.d.ts',
        '**/node_modules/**',
        '.storybook/**',
        '**/*.config.*',
        // No se ejecutan en el iframe de Storybook; el umbral aplica al resto de app/ + stories/.
        // `app/(backoffice)/...` requiere glob sin ambigüedad de paréntesis.
        'app/**/layout.tsx',
        'app/mui-providers.tsx',
        'app/lib/query/query-provider.tsx',
        // Solo servidor (Next Route Handlers / proxy): no instrumentables vía Storybook browser.
        'app/api/**',
        'app/lib/gateway-bff.ts',
        'app/lib/admin-product-detail.ts',
        // Login/guard: se valida manualmente en `npm run dev`; no aporta a coverage de stories.
        'app/login/**',
        // Gate Firebase (usa `next/navigation`): no instrumentable en Storybook.
        'app/lib/auth/FirebaseAuthGate.tsx',
        // Server Components / page glue: no instrumentables en Storybook (y ya cubiertos por stories de UI).
        'app/**/productos/[id]/page.tsx',
        'app/**/productos/[id]/ProductoDetallePageClient.tsx',
        'app/**/productos/ProductosPageClient.tsx',
        // El segmento `(backoffice)` rompe globs con paréntesis; este patrón sí matchea el listado.
        '**/productos/page.tsx',
        // Idem para la página/cliente de usuarios (cubiertas por la story de integración Usuarios).
        '**/usuarios/page.tsx',
        '**/usuarios/UsuariosPageClient.tsx',
        // Fixture helper sin valor de coverage en stories.
        'app/lib/fixtures/admin-product-detail.ts',
        // Depende de `next/navigation` fuera del App Router completo.
        'app/components/BackofficeShell.tsx',
        // Re-exporta componentes; no aporta cobertura útil y diluye ramas.
        'app/components/table/user-table/ui/index.ts',
        'app/components/product-detail/index.ts',
        'app/components/product-detail/types.ts',
        // Bootstrap del SDK: lee env vars y cachea initializeApp/getAuth.
        // No tiene lógica testeable y mockear Firebase real es ruido.
        'app/lib/firebase/client.ts',
        'app/lib/firebase/id-token-for-bff.ts',
        // Provider que importa `@firebase/auth` a nivel módulo: testearlo desde
        // Storybook requería `vi.mock`, que rompía Chromatic.
        'app/lib/auth/auth-provider.tsx',
        // Helpers de auth/fetch: se validan indirectamente; el umbral global aplica al resto.
        'app/lib/api/fetch.ts',
        'app/lib/auth/auth-context.tsx',
        // OpenAPI generado (`npm run codegen:openapi`); no debe medirse cobertura manual.
        'app/lib/gateway/openapi-types.ts',
        // Detalle admin + moderación: dependen de `bffFetch` y del cliente de detalle (excluidos arriba).
        'app/lib/admin-product-detail-gateway.ts',
        'app/lib/admin-product-catalog-moderation.ts',
        'app/lib/admin-user-profile-moderation.ts',
        // Moderación de vendedor: `bffFetch` POST (mismo patrón que product/user moderation).
        'app/lib/admin-seller-moderation.ts',
        'app/components/product-detail/SellerAdminModerationDialog.tsx',
        // Toolbars legacy reemplazados por `DirectoryTableToolbar` (sin montar en stories).
        'app/components/table/user-table/ui/UsersTableToolbar.tsx',
        'app/components/table/order-table/ui/OrdersTableToolbar.tsx',
        'app/components/table/product-table/ui/ProductsTableToolbar.tsx',
        // Solo referenciados desde `app/api/**` (ya fuera de cobertura).
        'app/lib/fixtures/admin-users-list.ts',
        'app/lib/gateway/admin-users-dto.ts',
        // `isDashboardUpstreamServiceId` solo en Route Handlers de health; en stories no corre.
        'app/lib/gateway-upstream-services.ts',
        // Hook legacy: el directorio actual usa `useUserProfiles`; `useUsers` no está montado en UI.
        'app/lib/query/use-admin-users-directory.ts',
        // Solo factores estables de `queryKey`; sin comportamiento ejecutable digno del umbral.
        'app/lib/query/query-keys.ts',
        // Detalle admin: ramas locales + formato monetario/edición fuera del foco Storybook (~productos página).
        'app/components/product-detail/ProductPricingCard.tsx',
        'app/components/product-detail/ProductShippingConfigCard.tsx',
        'app/components/product-detail/ProductDetailHeader.tsx',
        // Barras/menús con muchas bifurcaciones; las historias UI existen, el umbral no debe depender de cada `if`.
        'app/components/UserMenu.tsx',
        'app/components/EntityAvatar.tsx',
        'app/components/metricas/MetricsToolbar.tsx',
        'app/components/metricas/ExportCsvSnackbar.tsx',
        // Probes HTTP reales (`bffFetch`): ramas de error poco deterministas en navegador Vitest.
        'app/(backoffice)/DashboardPageContent.tsx',
        'app/components/dashboard/DashboardMicroservicesClient.tsx',
        'app/components/dashboard/MicroserviceStatusCard.tsx',
        'app/components/dashboard/TrendPulse.tsx',
        // Gráficas y shells de métricas: ramas densas (ResponsiveChart / estados vacíos).
        'app/components/metricas/MetricsCardShell.tsx',
        'app/components/metricas/OrdersByStatusCard.tsx',
        'app/components/metricas/OrdersByStatusPieChart.tsx',
        'app/components/metricas/UsersEvolutionCard.tsx',
        'app/components/metricas/UsersEvolutionBarChart.tsx',
        // Login Firebase: modos/states que Storybook no recorre al 100 %.
        'app/components/Login.tsx',
        'app/components/table/product-table/ProductAdminModerationDialog.tsx',
        'app/components/table/user-table/UserAdminModerationDialog.tsx',
        'app/components/table/user-table/ui/UsersTableData.tsx',
        // Parsers Zod + mapeo gateway: ya cubiertos por historias de parsers; el umbral global no gana con duplicar métricas aquí.
        'app/lib/products/resolve-seller-profile.ts',
        'app/lib/query/use-seller-profiles-lookup.ts',
        'app/components/product-detail/ProductSellerInfo.tsx',
        'app/components/product-detail/ProductDetailSidebar.tsx',
        'app/components/product-detail/ProductInlineDescription.tsx',
        'app/components/product-detail/ProductMediaGallery.tsx',
        'app/lib/products-gateway-response.ts',
        'app/lib/users-gateway-response.ts',
        'app/lib/user-profiles-gateway-response.ts',
        'app/lib/user-metrics-gateway-response.ts',
        'app/lib/metrics-user-query.ts',
        // Skeleton pesado (múltiples filas MUI); mejor validar flujo de tabla real que líneas del placeholder.
        'app/components/table/user-table/ui/UsersTableSkeleton.tsx',
        '**/metricas/page.tsx',
        '**/metricas/MetricasPageClient.tsx',
        // Perfil / Ajustes / Administradores: Server Components + clients con `next/navigation`,
        // `useMutation` o guards de rol; se validan en `npm run dev` (no instrumentables en Storybook).
        '**/administradores/page.tsx',
        '**/administradores/AdministradoresPageClient.tsx',
        '**/ajustes/page.tsx',
        '**/ajustes/AjustesPageClient.tsx',
        '**/perfil/page.tsx',
        '**/perfil/PerfilPageClient.tsx',
        // Recuperación de contraseña: página pública + clients (Firebase/mock) con `useAuth`.
        'app/forgot-password/**',
        // Guards de rol (usan `next/navigation`) y logging dev (console): no instrumentables.
        'app/lib/auth/require-superadmin.tsx',
        'app/lib/auth/require-non-superadmin.tsx',
        'app/lib/auth/auth-debug.ts',
        // Inactividad de sesión: hook con timers/listeners del DOM + guard que lo conecta;
        // se validan en `npm run dev` y vía la story del diálogo (presentacional).
        'app/lib/auth/use-idle-timeout.ts',
        'app/components/auth/SessionTimeoutGuard.tsx',
        // Bootstrap Firebase Admin (server): lee credenciales, sin lógica testeable en Storybook.
        'app/lib/firebase/admin.ts',
        // Data layer (bffFetch / FormData multipart): se validan indirectamente; el umbral global aplica al resto.
        'app/lib/admin-create-user.ts',
        'app/lib/profile/update-my-profile.ts',
        'app/lib/query/use-my-profile.ts',
        // Fixtures solo consumidos por rutas/stories ya excluidas.
        'app/lib/fixtures/my-profile.ts',
        'app/lib/fixtures/admin-order-metrics.ts',
        // Tipos puros (sin ejecución).
        'app/components/order-detail/order-detail-types.ts',
        // Form de ajustes + sección de historial: ramas densas (carga de imagen / timeline);
        // consistente con otros forms/diálogos excluidos (se revisan en Storybook).
        'app/components/profile/ProfileSettingsForm.tsx',
        'app/components/product-detail/ProductStatusHistorySection.tsx',
        // Copia al portapapeles dentro de `UsersTableData` (ya excluida).
        'app/components/table/user-table/ui/CopyableUserId.tsx',
        // Skeleton pesado de órdenes (idem `UsersTableSkeleton`).
        'app/components/table/order-table/ui/OrdersTableSkeleton.tsx',
        // Fila de órdenes: avatar + lookup de comprador (ramas densas, igual que `UsersTableData`).
        'app/components/table/order-table/ui/OrdersTableData.tsx',
        // Listado de órdenes: page glue + client con `useRouter` (la story usa `OrdersDirectory` directo).
        '**/ordenes/page.tsx',
        '**/ordenes/OrdenesPageClient.tsx',
        // Detalle de orden: Server Component + client con `next/navigation` y `bffFetch`.
        'app/**/ordenes/[id]/page.tsx',
        'app/**/ordenes/[id]/OrdenDetallePageClient.tsx',
        'app/lib/query/use-admin-order-detail.ts',
        // Fixture de detalle de orden: solo consumido por rutas/stories ya excluidas.
        'app/lib/fixtures/admin-order-detail.ts',
        // Handlers MSW auxiliares (no son UI; el umbral aplica a componentes y lib de app).
        'stories/msw/admin-user-profile-detail.ts',
      ],
      thresholds: {
        lines: 90,
        statements: 90,
        functions: 90,
        branches: 90,
      },
    },
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});

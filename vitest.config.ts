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
        // Provider que importa `@firebase/auth` a nivel módulo: testearlo desde
        // Storybook requería `vi.mock`, que rompía Chromatic.
        'app/lib/auth/auth-provider.tsx',
        // Helpers de auth/fetch: se validan indirectamente; el umbral global aplica al resto.
        'app/lib/api/fetch.ts',
        'app/lib/auth/auth-context.tsx',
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

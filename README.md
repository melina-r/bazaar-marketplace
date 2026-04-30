## Bazaar Backoffice

Backoffice en **Next.js** con desarrollo guiado por **Storybook**.

- **UI**: Material UI (MUI) + theme compartido
- **Mocks HTTP**: MSW (por historia)
- **TDD en Storybook**: tests de interacción con `play`
- **Calidad**: cobertura ≥ 90% en CI y regresión visual con Chromatic

## Empezar (developer quickstart)

Recomendado: usar la versión de Node definida en `.nvmrc` (ver [CONTRIBUTING.md](./CONTRIBUTING.md)).

```bash
npm ci
npm run storybook
```

La app Next (si la necesitás) corre con:

```bash
npm run dev
```

## Tests

```bash
npm run test:storybook
npm run test:storybook:coverage   # ./coverage; falla bajo 90% (umbrales en vitest.config)
```

La primera vez, si falla por Playwright:

```bash
npx playwright install chromium
```

## CI y calidad

GitHub Actions (`.github/workflows/ci.yml`) ejecuta en **pull requests** hacia `main`/`master`:

- lint (ESLint)
- build de Next.js
- tests de Storybook + cobertura
- build estático de Storybook
- Chromatic (tests visuales; corre solo en PRs a `main`)

Más detalle en **[CONTRIBUTING.md](./CONTRIBUTING.md)** y reglas para agentes en **[AGENTS.md](./AGENTS.md)**.

## Referencias útiles

- **Next.js**: [Documentación](https://nextjs.org/docs)
- **Storybook**: [Documentación](https://storybook.js.org/docs)
  - [Interaction testing (`play`)](https://storybook.js.org/docs/writing-tests/interaction-testing)
  - [Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon)
  - [Test coverage](https://storybook.js.org/docs/writing-tests/test-coverage)
- **Material UI (MUI)**:
  - [Getting started](https://mui.com/material-ui/getting-started/installation/)
  - [All components](https://mui.com/material-ui/all-components/)
  - [MUI + Tailwind v4](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/)
- **Tailwind CSS v4**: [Documentación](https://tailwindcss.com/docs)
- **MSW (Mock Service Worker)**:
  - [Quick start (MSW 2.x)](https://mswjs.io/docs/quick-start)
  - [`http` handlers](https://mswjs.io/docs/http/intercepting-requests)
- **Vitest**: [Documentación](https://vitest.dev/guide/)
- **Playwright**: [Documentación](https://playwright.dev/docs/intro)
- **Chromatic**:
  - [Docs](https://www.chromatic.com/docs/)
  - [GitHub Actions](https://www.chromatic.com/docs/github-actions/)

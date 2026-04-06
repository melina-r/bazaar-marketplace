This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Contribuir

- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — flujo de trabajo (Storybook, MSW, **tests de interacción `play`** y TDD), **Material UI + Tailwind v4**, revisión e integración en Next. Pautas para asistentes con IA: [AGENTS.md](./AGENTS.md).

### Tests (Storybook + Vitest)

```bash
npm run test:storybook
npm run test:storybook:coverage   # cobertura V8 → ./coverage; falla bajo 90 % (umbrales en vitest.config)
```

La primera vez, si falla por Playwright: `npx playwright install chromium`.

**CI:** GitHub Actions (`.github/workflows/ci.yml`): lint, build Next, tests Storybook + cobertura, build Storybook, [Chromatic](https://www.chromatic.com/) (definir secreto `CHROMATIC_PROJECT_TOKEN` en el repo). Detalle en [CONTRIBUTING.md](./CONTRIBUTING.md).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

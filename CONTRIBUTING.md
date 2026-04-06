# Guía de contribución — Bazaar Backoffice

Este documento describe **cómo trabajamos** en el front del backoffice: flujo con **Storybook + MSW + tests de interacción (`play`)**, **Material UI (Material Design)** y **Tailwind CSS v4**. Las reglas que también leen los agentes están resumidas en [AGENTS.md](./AGENTS.md).

## Objetivo del flujo

- Fijar **criterios de aceptación visuales y de comportamiento ante la API** antes de invertir en integración completa en Next.js.
- Reducir ambigüedad entre “lo que pidió el equipo” y “lo que generó el agente”.
- Mantener un **contrato revisable** (stories + handlers + `play`) que se pueda citar en PRs y en la defensa del proyecto.

## Sistema de diseño y estilos (MUI + Tailwind)

**Decisión:** la interfaz del backoffice sigue **Material Design** vía **[Material UI (MUI)](https://mui.com/material-ui/getting-started/installation/)**. **Tailwind CSS v4** permanece para **utilidades** (layout rápido, spacing, responsive) cuando no compite con el sistema de componentes.

### Reglas de oro

1. **Componentes de producto** (formularios, tablas, diálogos, feedback, navegación): preferir **componentes MUI** (`@mui/material`) y el **theme** (`app/theme.ts`: `createTheme`, paleta, `typography`, overrides).
2. **Estilos de componentes MUI:** usar primero **`sx`**, **`slotProps`** o **theme overrides**. Evitar duplicar la misma decisión en Tailwind y en `sx`.
3. **Tailwind:** usar **`className`** en **contenedores y layouts**; en la raíz del mismo elemento que MUI, las utilidades pueden **no** ganar a los estilos sin capa de Emotion — preferir **`sx`**, **`slotProps`** o un **wrapper** con Tailwind.
4. **Tipografía:** **Roboto** vía `@fontsource/roboto` (carga en `app/globals.css`). No mezclar otra fuente como principal sin acuerdo del equipo.
5. **Cambios de tema global** (colores, densidad, variantes): editar **`app/theme.ts`** y documentar en PR/ADR si es decisión de diseño.

### Integración técnica MUI + Tailwind v4

La guía de MUI recomienda `enableCssLayer` para que Tailwind y MUI convivan en capas nombradas. Con **Tailwind v4 + PostCSS** en este repo, el CSS generado puede **reordenar o fusionar** capas (`@layer mui,components;` etc.) y el **preflight** termina por encima de `@layer mui`, de modo que los botones MUI se ven “sin estilo” en Storybook y en la app.

**Estrategia adoptada:** desactivar `enableCssLayer` y dejar que Emotion inyecte estilos **fuera de capas**, que en cascada **vencen** al preflight en `@layer base`. Coste: no confiar en utilidades Tailwind en el **mismo nodo** que la raíz de un componente MUI para sobrescribir su apariencia; usar `sx`, `slotProps` o un contenedor con `className`.

- **Next.js:** `AppRouterCacheProvider` con **`enableCssLayer: false`** en `app/mui-providers.tsx`.
- **CSS:** `@import "tailwindcss"` en `styles/tailwind.css`; `app/globals.css` importa fuentes + ese archivo (comentario en `styles/tailwind.css`).
- **Storybook:** `StyledEngineProvider injectFirst` (sin `enableCssLayer`) + mismo `theme` y `app/globals.css`; `viteFinal` sigue deduplicando `@emotion/*` y React.

Referencias:

- [Instalación Material UI](https://mui.com/material-ui/getting-started/installation/)
- [Integración Tailwind CSS v4 + Material UI](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/)

### Storybook

Las historias deben verse como en la app: el **preview** envuelve con `StyledEngineProvider injectFirst`, `ThemeProvider` (mismo `app/theme.ts`) y `CssBaseline`, e importa `app/globals.css`.

### Tests de interacción (`play`)

Las historias pueden incluir una función **`play`** que simula al usuario (clic, teclado) y **aserta** el resultado en el navegador real. APIs: [`storybook/test`](https://storybook.js.org/docs/writing-tests/interaction-testing) (`expect`, `fn`, `userEvent`, `canvas` del callback de `play`).

- **En Storybook:** panel **Interactions** para depurar paso a paso.
- **En CI / terminal:** `npm run test:storybook` (Vitest + `@storybook/addon-vitest` + Playwright). La primera vez en una máquina nueva hace falta instalar el navegador: `npx playwright install chromium`.
- **Cobertura:** `npm run test:storybook:coverage` genera `coverage/` (V8), p. ej. `lcov.info` para Codecov u otra herramienta. Mide código bajo `stories/` y `app/` ejecutado al correr las historias (incluye `play`). **Umbral global para CI / merge:** **90 %** en líneas, statements, funciones y branches (`vitest.config.ts` → `coverage.thresholds`). Archivos de entrada Next que no se montan en el iframe de Storybook (`app/layout.tsx`, `app/page.tsx`, `app/mui-providers.tsx`) están **excluidos** del cómputo; el resto del código incluido debe mantenerse cubierto con historias y `play`. Ver [Test coverage | Storybook](https://storybook.js.org/docs/writing-tests/test-coverage).
- **Convención:** priorizar consultas al estilo Testing Library (`getByRole`, `findByText`, …) antes que `data-testid`.

Referencia: [Interaction testing | Storybook](https://storybook.js.org/docs/writing-tests/interaction-testing).

### CI (GitHub Actions) y Chromatic

El workflow [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) ejecuta, en paralelo cuando aplica: **ESLint**, **build Next.js**, **tests Storybook con cobertura** (Playwright Chromium) y **build estático de Storybook**.

El job **Chromatic** publica el build para regresión visual y compara contra el baseline. **Por defecto, publicamos solo desde CI** (no desde máquinas locales) para mantener control de snapshots y del consumo de cuota.

Referencias:

- Docs Chromatic + GitHub Actions: [Automate Chromatic with GitHub Actions](https://www.chromatic.com/docs/github-actions/)
- Storybook en CI: [Testing in CI | Storybook](https://storybook.js.org/docs/writing-tests/in-ci)

### Qué evitar

- Estilar “a mano” con `style={{}}` o clases arbitrarias lo que ya resuelve un componente MUI estándar.
- Introducir otra librería de UI sin decisión de equipo y ADR.
- Activar `enableCssLayer` sin comprobar en Storybook que MUI no quede “aplanado” por el preflight (con Tailwind v4 puede volver a romperse).

## Prerrequisitos

- **Node.js:** usar la versión definida en `.nvmrc` (alineada con el CI).
- **Storybook** (`npm run storybook`) y **MSW** con [msw-storybook-addon](https://storybook.js.org/addons/msw-storybook-addon): `staticDirs` → `public`, `initialize()` y `mswLoader` en preview.
- **Tests de interacción:** `npm run test:storybook`; cobertura: `npm run test:storybook:coverage`. Si Vitest falla por Playwright: `npx playwright install chromium` una vez.
- **MUI + Emotion + integración Next** ya cableadas; no duplicar providers en cada página (usar `app/layout.tsx` → `MuiProviders`).
- Guía local de Next: [AGENTS.md](./AGENTS.md).

## Node.js y NVM (recomendado)

Para evitar “en mi máquina funciona” y que el CI coincida, este repo define la versión de Node en **`.nvmrc`**.

### Instalación de NVM

Seguí la guía oficial de NVM: [nvm-sh/nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

Notas rápidas:

- En macOS con zsh, normalmente se instala y luego se habilita en `~/.zshrc` (la propia guía te lo indica).
- Reiniciá la terminal o recargá tu shell después de instalar.

### Uso diario en el repo

Desde la raíz del proyecto:

```bash
nvm install
nvm use
node -v
```

Si usás `direnv` u otra herramienta, podés automatizar el `nvm use`, pero no es obligatorio.

## Rol del desarrollador (flujo tipo TDD en Storybook)

Objetivo: que el comportamiento quede fijado por **pruebas ejecutables** antes de cerrar la implementación visual.

1. **Especificación:** escribir qué se quiere lograr con contexto (historia de usuario, pantalla, restricciones, API).
2. **Test de interacción primero:** en la misma historia (o historia mínima), escribir **`play`** con las aserciones y acciones de usuario que definen “hecho” (puede fallar al principio). Eso es el contrato TDD: rojo → implementación → verde con `npm run test:storybook`.
3. **Stories + MSW + UI:** completar estados (éxito, vacío, error, carga), handlers alineados al gateway y componentes **MUI** hasta que los `play` pasen.
4. **Revisar en Storybook** cada variante (Interactions, datos realistas, accesibilidad básica).
5. **Decidir:** aceptar, pedir cambios concretos o rechazar y acotar el pedido.
6. **Integrar en Next** cuando las stories aceptadas —incluidos los `play`— reflejan el comportamiento acordado.

## Cómo arrancar (¿por dónde empiezo?)

Si no sabés cómo iniciar una tarea, el primer mensaje al agente puede ser literalmente:

> “Quiero implementar X. ¿Por dónde empiezo?”

La idea es que el agente **no** te devuelva solo un template genérico, sino que te guíe con un **brief conversacional**: te hace preguntas cortas, y con tus respuestas arma un plan de trabajo TDD en Storybook.

### Guía de preguntas (lo que el agente debería preguntarte)

1. **Objetivo y usuario**: ¿qué pantalla/flujo es y para quién (rol)?
2. **Definición de “hecho”**: 3–7 criterios de aceptación observables.
3. **API / gateway**:
   - Método + path(s)
   - Auth/permiso esperado (401/403)
   - Ejemplos de respuesta (mínimo: éxito + 1 error)
4. **Estados que debe cubrir Storybook**: loading, vacío, error(s), éxito (y permisos si aplica).
5. **Interacciones clave** (TDD): ¿qué acciones de usuario deben quedar “congeladas” en `play`? (ej. escribir en filtros, submit, ver un `Alert`, deshabilitar botón, etc.)
6. **Fuera de alcance**: qué explícitamente NO se hace en esta iteración.
7. **Notas de UI**: componentes MUI probables (ej. `TextField`, `Dialog`, `Alert`, `Table`) y restricciones visuales relevantes.

### Resultado esperado del brief (lo que el agente te devuelve)

Con tus respuestas, el agente debería devolverte:

- **Mapa de historias**: lista de stories (1 por estado) con nombre claro.
- **Contrato de tests**: para cada story importante, una descripción precisa de qué hace el `play` (pasos + asserts).
- **MSW**: handlers por historia (URLs exactas, status codes, payloads).
- **Checklist de revisión**: qué validar en Storybook antes de integrar en Next.
- **Plan de implementación**: orden sugerido (primero `play` que falla → UI mínima → MSW → estados → refinar UI).

### Ejemplo (formato “robusto”, no copy/paste ciego)

**Pedido humano:**

- Objetivo: “Pantalla de Gestión de Usuarios (admin) con búsqueda y bloqueo/desbloqueo”
- API: `GET /api/gateway/admin/users?query=…`, `POST /api/gateway/admin/users/:id/block`
- Criterios de aceptación:
  - Buscar por email y ver resultados
  - Mostrar vacío si no hay resultados
  - Mostrar error 503 con `Alert`
  - Bloquear usuario: confirma en `Dialog`, deshabilita botón mientras carga, muestra `Snackbar` al éxito

**Salida esperada del agente:**

- **Stories**
  - `Users/Loading`
  - `Users/Empty`
  - `Users/Error503`
  - `Users/Results`
  - `Users/BlockFlow`
- **`play` (contrato)**
  - `Users/Results`: type en search → espera que la tabla muestre filas
  - `Users/BlockFlow`: click “Bloquear” → abre `Dialog` → confirmar → espera `Snackbar` “Bloqueado”
- **MSW**
  - `GET /api/gateway/admin/users` → 200/[]/503 según historia
  - `POST /api/gateway/admin/users/:id/block` → 200 o 403 según historia extra (si aplica)

Ese es el nivel de detalle que buscamos: suficiente para implementar sin inventar comportamiento a mitad de camino.

## Cómo pedir trabajo a un agente (plantilla)

Copiá y completá bloques como este en el chat o en la descripción de la tarea:

```text
## Objetivo
[Una frase: qué pantalla o flujo del backoffice]

## Criterios de aceptación (humano)
- [ ] …
- [ ] …

## Tests de interacción (obligatorio para UI con comportamiento)
Describí qué debe hacer cada `play` (o listá historias con play) — idealmente **antes** de la implementación fina:
- Historia / estado: … → play: [ej. clic en Guardar → expect toast “Guardado”; o findByRole alert con 403]
- …

## API (gateway)
- Método + path: [ej. GET /admin/users]
- Query/body relevantes: …
- Respuestas a cubrir en stories: éxito (200), vacío, 401/403, 422, 500 (o las que apliquen)

## UI / sistema de diseño
- Componentes MUI a usar (ej. DataGrid, TextField, Dialog) o patrón (lista + filtros).
- Estados: loading (Skeleton/CircularProgress), vacío, error (Alert).

## Stories esperadas (mínimo)
- Estado: …
- Estado: …

## Fuera de alcance
- …

## Orden de entregables (TDD Storybook)
1. Historias con **funciones `play`** que fallen hasta tener la UI/MSW correctos; luego `npm run test:storybook` en verde.
2. MSW y MUI alineados al theme en esas mismas historias.
3. Integración en app Next según [AGENTS.md](./AGENTS.md).
```

Ajustá la plantilla si la tarea es solo componente interno (sin llamada HTTP) o si es excepción trivial (ver abajo).

## Revisión de propuestas (stories + MSW)

Durante la revisión, comprobá al menos:

- Donde haya comportamiento interactivo o asíncrono, hay **`play`** que ejecute `npm run test:storybook` sin fallos.
- Los **handlers MSW** coinciden con el **path y método** que usará el cliente (incluido prefijo del gateway o `baseURL`).
- Hay historia para **éxito** y para **fallos** que el usuario puede ver (no solo el camino feliz).
- **Loading / skeleton** si la UI lo promete; **vacío** si el listado puede ser cero ítems.
- **MUI:** uso coherente del theme, sin estilos contradictorios entre `sx` y utilidades Tailwind en el mismo elemento sin necesidad.
- Nada de datos sensibles en mocks (emails reales, tokens); usá datos ficticios.

Si algo falla, pedí cambios concretos: “en la story X, el handler debe devolver 403 y el copy debe ser …”.

## Después de aceptar las stories

- Integrar en **Next.js** (`app/`) con **MUI** y llamadas al gateway donde corresponda.
- Manejo explícito de **error y latencia** (requisitos del trabajo práctico).
- En PR: enlace a historia/tarea, nota o captura de Storybook si aplica, y referencia a handlers si son relevantes.

## Excepciones (no aplicar el flujo completo)

No hace falta forzar “stories + MSW + `play` primero” para:

- Cambios de **texto o estilos** sin nuevo comportamiento ni nuevas llamadas a API.
- **Refactors** que no cambian contratos HTTP ni estados visibles nuevos.
- **Configuración** (ESLint, CI, deps) sin UI nueva.

En esos casos, un PR pequeño y descriptivo alcanza (un `play` mínimo de humo opcional si la historia sigue siendo útil para regresiones).

## Referencias

- Reglas para agentes y Next.js: [AGENTS.md](./AGENTS.md)
- Material UI — instalación: [mui.com/material-ui/getting-started/installation](https://mui.com/material-ui/getting-started/installation/)
- MUI + Tailwind v4: [mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4](https://mui.com/material-ui/integrations/tailwindcss/tailwindcss-v4/)
- Addon MSW + Storybook: [Mock Service Worker | Storybook](https://storybook.js.org/addons/msw-storybook-addon)
- MSW: [mswjs.io](https://mswjs.io/docs/)
- Tests de interacción: [Interaction testing | Storybook](https://storybook.js.org/docs/writing-tests/interaction-testing)
- Cobertura: [Test coverage | Storybook](https://storybook.js.org/docs/writing-tests/test-coverage)
- Vitest + Storybook: [Test addon | Storybook](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon)
- CI: [Testing in CI | Storybook](https://storybook.js.org/docs/writing-tests/in-ci)

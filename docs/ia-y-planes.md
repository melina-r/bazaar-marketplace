# Uso de IA y convención de planes

El enunciado de la cátedra pide explícitamente evidencia de "flujos estructurados de trabajo con IA" (ej. `AGENTS.md`, `.agents/skills` o equivalentes) y aclara que lo que se evalúa no es si se usó IA sino la calidad de la dirección: las decisiones de arquitectura tienen que ser del equipo, no defaults aceptados sin criterio, y cada integrante tiene que poder explicar y defender cualquier parte del código. Esta página resume cómo lo resuelve el equipo, repo por repo.

## Dos convenciones conviven en el equipo

No todos los repos usan el mismo asistente ni el mismo archivo de reglas — depende del stack:

### `CLAUDE.md` + `.claude/` (servicios Python/FastAPI e infraestructura)

Usado en `bazaar-orders`, `bazaar-products`, `bazaar-profiles` y `bazaar-compose`. Patrón típico:

- **`CLAUDE.md`** en la raíz: idioma de trabajo, convenciones de naming, workflow TDD estricto (tests antes que código de producción), y qué documentos leer primero.
- **`.claude/commands/`**: comandos reutilizables (ej. `check.md` para correr lint + tipado, `test.md` para correr la suite).
- **`.claude/skills/`**: skills específicas del repo (ej. `architecture`, `architecture-decision-records`, `codebase-onboarding`).
- **`.claude/settings.json`**: permisos y configuración del agente para ese repo.

### `AGENTS.md` + `.agents/` + `.cursor/` (frontend Next.js)

Usado en `bazaar-backoffice`. Mismo espíritu, distinto formato porque el stack (Next.js + Storybook) trae sus propias convenciones de UI:

- **`AGENTS.md`** en la raíz: reglas de Next.js, Material UI, MSW, y el flujo de trabajo de UI (TDD vía Storybook con tests de interacción `play` antes de integrar a `app/`).
- **`.agents/skills/`**: skills puntuales (ej. `web-design-guidelines`, `vercel-react-view-transitions`, `vercel-react-best-practices`).
- **`CLAUDE.md`** en la raíz es solo un puntero (`@AGENTS.md`) para que Claude Code lea el mismo archivo de reglas que cualquier otro agente.
- **`.cursor/`**: el repo también trae reglas para Cursor, otro asistente de IA usado en paralelo.

## Convención de "planes"

Para el trabajo incremental dentro de un servicio, varios repos (`bazaar-orders`, `bazaar-compose`) usan una carpeta `docs/plans/` con un plan por archivo (`plan-<N>-<slug>.md`), frontmatter con `estado` y `fecha`, y un `_template.md` como base para planes nuevos. Cada plan define checkpoints concretos con los tests que tienen que pasar en cada uno. Los planes cerrados se mantienen como referencia histórica (no se borran).

Las decisiones de arquitectura que requieren justificar alternativas descartadas se documentan aparte, en `docs/adr/`, siguiendo el formato estándar de ADR (contexto, decisión, alternativas consideradas, consecuencias). Cada servicio mantiene las suyas — no hay todavía una carpeta de ADRs transversales a nivel de todo el sistema.

## Por qué importa para la defensa del proyecto

Esta combinación (`CLAUDE.md`/`AGENTS.md` + planes + ADRs) es la traza escrita de *por qué* se tomó cada decisión, no solo *qué* se implementó — es lo que cada integrante necesita para poder explicar y defender cualquier parte del código, incluida la que no escribió personalmente.

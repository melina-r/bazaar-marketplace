---
description: Corre `npm run lint` y `npm run build` e interpreta el resultado
allowed-tools: Bash(npm run lint:*), Bash(npm run build:*)
---

Corré `npm run lint` (ESLint) y después `npm run build` (`nest build`, valida tipos de TypeScript) en el directorio raíz del repositorio.

Cuando termine:

- Si ambos pasan sin errores, confirmá en una línea que el código está limpio.
- Si hay errores, agrupalos por archivo y por tipo (lint, tipos). Para cada error, mostrá el path, la línea y una explicación breve del problema. **No apliques fixes automáticamente** — proponé los cambios y esperá a que el usuario decida.
- Si los errores son muchos (>10), resumí los patrones comunes en vez de listar uno por uno.

Recordá respetar las convenciones del proyecto al sugerir fixes (ver `CLAUDE.md`).

---
description: Corre `npm run test` y `npm run test:e2e` e interpreta el resultado
allowed-tools: Bash(npm run test:*), Bash(npm run test:e2e:*)
---

Corré `npm run test` (unit, Jest) y después `npm run test:e2e` (contract tests) en el directorio raíz del repositorio.

Cuando termine:

- Si todos los tests pasan, confirmá en una línea con el número de tests de cada suite.
- Si hay fallas, agrupalas por archivo de test. Para cada falla, mostrá:
  - Nombre del test
  - Tipo de error (assertion, exception, timeout)
  - Mensaje relevante (sin pegar todo el stack trace — solo lo que ayuda a diagnosticar)
  - Hipótesis breve de causa raíz si es evidente
- **No modifiques tests ni código de producción automáticamente** — proponé qué tocar y esperá a que el usuario decida.

---
estado: en_curso          # en_curso | cerrado
plan: <N>
nombre: <nombre corto>
fecha_inicio: YYYY-MM-DD
fecha_cierre:             # se completa al cerrar
commits: []               # se completa al cerrar con la lista de hashes
---

# Plan <N> — <nombre>

> Template para planes de implementación. Copiar este archivo a `docs/plans/plan-<N>-<slug>.md`, completar el frontmatter y borrar las notas en cursiva.
>
> Las secciones marcadas con _(omitir si no aplica)_ se pueden borrar enteras cuando no haya contenido.

## Progreso

> Marcar `[x]` cuando el CP esté completo y commiteado. Sirve para que cualquier agente nuevo (o vos, después) vea el estado actual de un vistazo.

- [ ] CP-<N>.1 — `<título corto>`
- [ ] CP-<N>.2 — `<título corto>`

## Contexto

_Por qué este plan ahora. Qué riesgo cubre. Qué habilita para los planes siguientes._

## Objetivo

_Qué entregamos al cerrar el plan, en 1-2 líneas._

## Historias del enunciado cubiertas _(omitir si no aplica)_

| # | Historia | CA cubiertos |
|---|---|---|
| <num> | <título> | <lista de CAs o "todos"> |

## Hallazgos previos a planear

_Resultado de Phase 1 de exploración: qué ya existe en el repo, qué sirve tal cual, qué hay que adaptar, qué no existe._

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| ... | ya existe / hay que adaptar / falta | `path/al/archivo.ts` |

## Decisiones a cerrar antes de codear

_Preguntas para el usuario antes de redactar los checkpoints. Se completan vía AskUserQuestion durante el planning._

1. ...
2. ...

## Decisiones cerradas

_Resoluciones de las preguntas anteriores. Cuando el plan ejecuta, este es el contrato._

| Decisión | Resolución |
|---|---|
| ... | ... |

## Checkpoints

> Cada checkpoint = 1 commit. Cada commit deja `npm run test` y `npm run test:e2e` verdes.
> El estado de cada CP se mantiene en línea (`**Estado:**`) y reflejado en la lista de Progreso de arriba.

---

### CP-<N>.1 — <título corto>

**Estado:** pending  <!-- pending | in_progress | completed -->

**Idea / Por qué**

_Rationale de este CP en 2-3 líneas. Por qué este orden, qué cubre, qué riesgo evita._

**Tests a escribir**

_Solo listar las capas que se tocan en este CP. Borrar las que no aplican._

_E2E contract test (`test/*.contract.e2e-spec.ts`)_
- `<descripción del it()>` — qué prueba (request → status, headers de identidad forwardeados, body).

_Unit spec (`src/**/*.spec.ts`)_
- `<descripción del it()>` — qué prueba (solo lógica no trivial: guards, clients con transformaciones de query/headers).

**Implementación**

- Archivos a crear: `path/al/archivo.ts`.
- Archivos a modificar: `path/al/archivo.ts` (qué cambia).
- Detalles concretos que ayuden a ejecutar sin re-analizar.

**Mensaje del commit (propuesta)**

Subject ≤ 72 chars, imperativo presente, sin punto final, sin scope obligatorio. Tipo según `git-conventional-commits.yaml` (`feat`/`fix`/`refactor`/`perf`/`style`/`test`/`build`/`ops`/`docs`/`chore`/`merge`/`revert`).

```
feat: <imperativo corto>
```

---

### CP-<N>.2 — <título>

_(repetir sección por cada CP)_

---

## Definition of Done del plan

- `npm run test` y `npm run test:e2e` verdes.
- `npm run lint` sin errores.
- `npm run build` sin errores.
- CI verde en la PR del plan.
- Documentos actualizados: <lista de docs/X.md, CLAUDE.md, memory si aplica>.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

_Lo que explícitamente NO se hace en este plan, para no scope creep._

- ...
- ...

## Resumen de commits

_Se completa conforme avanza la ejecución._

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| <N>.1 | feat / fix / docs / chore | `<...>` | <hash al cerrar> |

## Notas de ejecución _(omitir si no aplica)_

_Espacio para anotaciones que aparecen durante la ejecución y no estaban en el plan original (decisiones revisadas, bugs encontrados, etc.). Sirve de input para las "lecciones" que se distribuyen a CLAUDE.md al cerrar el plan._

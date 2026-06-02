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

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| <num> | <título> | <lista de CAs o "todos"> |

## Hallazgos previos a planear

_Resultado de Phase 1 de exploración: qué ya existe en el repo, qué sirve tal cual, qué hay que adaptar, qué no existe._

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| ... | ya existe / hay que adaptar / falta | `path/al/archivo.py` |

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

> Cada checkpoint = 1 commit. Cada commit deja CI verde. TDD: tests primero, implementación después.
> El estado de cada CP se mantiene en línea (`**Estado:**`) y reflejado en la lista de Progreso de arriba.

---

### CP-<N>.1 — <título corto>

**Estado:** pending  <!-- pending | in_progress | completed -->

**Idea / Por qué**

_Rationale de este CP en 2-3 líneas. Por qué este orden, qué cubre, qué riesgo evita._

**Tests a escribir (TDD: primero estos, después la implementación)**

_Solo listar las capas que se tocan en este CP. Borrar las que no aplican._

_Capa Router (HTTP, contrato de API)_
- `test_X` — qué prueba (entrada → salida esperada, status, body).

_Capa Service (lógica de negocio)_
- `test_Y` — qué prueba (flujo, casos de error, mocks de repos/clients).

_Capa Repository (persistencia)_
- `test_Z` — qué prueba (queries, side effects en DB, integridad).

_Capa Model (validaciones de dominio, transiciones de estado)_
- `test_W` — qué prueba (constructor inválido, transición prohibida, invariante).

_Capa Client (integración con servicios externos)_
- `test_V` — qué prueba (request enviado, manejo de status code, errores de red).

**Implementación**

- Archivos a crear: `path/al/archivo.py`.
- Archivos a modificar: `path/al/archivo.py` (qué cambia).
- Detalles concretos que ayuden a ejecutar sin re-analizar.

**Mensaje del commit (propuesta)**

Subject ≤ 72 chars, imperativo, scope `orders`. Body opcional, máximo 3 bullets cortos. Sin punto final en el subject. Tipo según `commitlint.config.mjs` (`feat`/`fix`/`docs`/`refactor`/`test`/`chore`/...).

```
feat(orders): <imperativo corto>
```

---

### CP-<N>.2 — <título>

_(repetir sección por cada CP)_

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ <X>%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- Los CA de las historias <#> tienen al menos un test automático cada uno.
- Documentos actualizados: <lista de docs/X.md, CLAUDE.md, memory si aplica>.
- `docs/orders_roadmap.md` marca el plan como completado.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Threshold de coverage del plan _(omitir si no aplica)_

- Threshold mínimo al arrancar el plan: **<Y>%**.
- Threshold mínimo al cerrar el plan: **<X>%** (subir en el `Makefile` durante el último CP).
- Trayectoria objetivo: P0 → 50% / P1 → ?? / P2 → ?? / ... / Pn → 70%.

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

_Espacio para anotaciones que aparecen durante la ejecución y no estaban en el plan original (decisiones revisadas, bugs encontrados, etc.). Sirve de input para las "lecciones" que se distribuyen a CLAUDE.md/README al cerrar el plan._

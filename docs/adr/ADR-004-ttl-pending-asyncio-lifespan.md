# ADR-004: TTL de órdenes PENDING via asyncio + lifespan de FastAPI

- **Status**: Superseded by [[ADR-005]] (2026-06-21) — se eliminó el TTL job propio; Pagos notifica el vencimiento de sesión de Stripe reusando el callback `REJECTED` existente.
- **Date**: 2026-05-26
- **Related**: [[ADR-002]] (decremento duro de stock), [[ADR-003]] (saga del checkout)

## Context

Por [[ADR-002]], cuando un usuario inicia el checkout, Órdenes pide a Productos que decremente el stock antes de que el pago esté confirmado. Si el comprador abandona la sesión de Stripe sin pagar, la orden queda en estado `PENDING` con stock bloqueado.

Sin un mecanismo que cancele esas órdenes vencidas, el stock queda colgado indefinidamente, perjudicando a otros compradores que querrían comprar el mismo producto. El propio documento original de diseño ya identifica la necesidad de purgar órdenes `PENDING` mayores a un umbral (ej. 15 minutos).

Dos preguntas independientes:

1. **¿Activo (un job que escanea periódicamente) o reactivo (chequeo on-demand en cada operación)?**
2. **¿Dónde corre el código del job?**

Sobre la primera, el enfoque reactivo (chequear si hay PENDING vencidas del propio user al recibir un nuevo POST) cubre solo el caso del mismo comprador. **El stock colgado de un comprador que nunca vuelve queda sin liberar**, perjudicando a otros compradores. Por eso descartamos "solo reactivo".

Sobre la segunda, FastAPI no provee programación periódica nativa (`BackgroundTasks` corre tareas post-response, no en intervalos). Las alternativas son:

- **Tarea asyncio arrancada desde el lifespan** (sin dependencias externas).
- **`fastapi-utils` con decorator `@repeat_every`** (dependencia chica que encapsula lo anterior).
- **APScheduler** (scheduler completo con triggers, jobstores, etc.).
- **Sidecar / proceso separado** (mismo image, entrypoint distinto).
- **Cron externo** (k8s CronJob, scheduler de la PaaS).

## Decision

Adoptamos **un job activo que corre como tarea asyncio dentro del propio proceso de FastAPI, arrancado desde el `lifespan` del app**.

### Forma esperada

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(_purge_loop())
    yield
    task.cancel()
    with contextlib.suppress(asyncio.CancelledError):
        await task

async def _purge_loop():
    while True:
        try:
            await asyncio.sleep(PURGE_INTERVAL_SECONDS)
            await purge_expired_pending_orders()
        except asyncio.CancelledError:
            break
        except Exception:
            logger.exception("purge_loop iteration failed")
```

La función `purge_expired_pending_orders()` es **pura**: hace una query para encontrar órdenes `PENDING` (y también las pre-`PENDING` de la saga, ver [[ADR-003]]) con `created_at` anterior al umbral, las marca como canceladas y dispara los `release` a Productos por cada una.

### Concurrencia entre réplicas

Para evitar que con N réplicas el job se ejecute N veces en paralelo, usamos un **advisory lock de Postgres** (`pg_try_advisory_lock`) al comienzo de cada iteración. La réplica que toma el lock procesa; las demás detectan que el lock está tomado y abortan ese tick. El lock se libera al finalizar la iteración o al caer la conexión.

### Estado de implementación

**Postergada**. El usuario decidió que la implementación se hará "mucho más adelante", priorizando otros bloques de trabajo. El sistema puede funcionar sin TTL — solo deja stock colgado en escenarios de abandono. **Pendiente de implementar antes del checkpoint en el que se evalúe robustez de los flujos distribuidos**, para evitar que el demo / pruebas de carga muestren stock colgado.

## Alternatives considered

### Alternativa A — Reactivo puro (chequeo on-demand)

Chequear "¿hay PENDING vencidas?" solo en cada POST /orders/checkout u otras operaciones críticas.

- **Por qué se descartó**: no libera stock si el usuario abandona y nunca vuelve. El stock colgado perjudica a *otros* compradores, no al mismo, y solo el otro comprador podría disparar la limpieza — pero recién al intentar comprar el mismo producto, con un flujo enredado (Productos rechaza por stock → Órdenes busca PENDING vencidas que bloqueen ese producto → purga → reintenta).

### Alternativa B — `fastapi-utils` con `@repeat_every`

Decorator que envuelve exactamente el patrón asyncio + lifespan.

- **Por qué se descartó**: suma una dependencia externa para ahorrar ~15 líneas de boilerplate. La librería está mantenida pero menos activamente que en 2021. Para un código que va a vivir en producción, preferimos no acoplar a la salud de una librería de terceros cuando el equivalente nativo es trivial.

### Alternativa C — APScheduler

Scheduler completo con triggers (interval, cron, date), jobstores (memoria, Postgres), executors.

- **Por qué se descartó**: overkill para "ejecutar una función cada N minutos". APScheduler tiene sentido cuando se necesitan cron expressions, jobs persistidos entre reinicios, scheduling dinámico, etc. — ninguno aplica acá. Si en el futuro aparece alguna de esas necesidades, migrar de asyncio loop a APScheduler son ~10 líneas.

### Alternativa D — Sidecar (proceso separado)

Misma image, distinto entrypoint (`orders-worker`), deploy adicional que solo corre el cron.

- **Por qué se descartó**: separa el workload de requests del de background, lo cual es prolijo pero suma un deploy y un dashboard de health más. Para el alcance de este TP el aislamiento no se justifica. Si la app crece y el background empieza a consumir recursos significativos, esta opción puede revisitarse — la función `purge_expired_pending_orders()` es pura y se mueve sin esfuerzo.

### Alternativa E — Cron externo (k8s CronJob, scheduler de la PaaS)

La infra dispara periódicamente un endpoint interno o ejecuta un comando del contenedor.

- **Por qué se descartó**: acopla la lógica de negocio a la infra de deploy. Decisiones que el equipo de infra todavía no tomó (qué orquestador, qué PaaS) determinarían si esto es viable. Preferimos una solución autocontenida en el servicio.

## Consequences

### Positivas

- Cero dependencias externas (solo stdlib + Postgres).
- Setup en ~20 líneas en el lifespan del app.
- La función de purga es pura, fácilmente testeable de manera unitaria sin levantar el scheduler.
- El advisory lock de Postgres es probado y barato; permite escalar horizontalmente sin esfuerzo extra.
- Migración a una alternativa más sofisticada (APScheduler, sidecar) es directa cuando / si se necesita.

### Negativas

- El job comparte runtime con el handler de requests. Si la purga llega a ser pesada (algo que no esperamos), puede degradar la latencia de la API.
- La lógica de retry / dead-letter / monitoreo del job tiene que escribirse a mano (no hay framework que la encapsule).
- Si el proceso muere durante la purga, el lock advisory se libera (al caer la conexión), pero las cancelaciones pueden quedar a medias — la idempotencia del `release` ([[ADR-002]]) mitiga esto: al levantarse y reintentar, el `release` ya aplicado es no-op.

### Riesgos / TODOs

- **No olvidar implementar antes del checkpoint donde se evalúe robustez** del flujo distribuido. El riesgo de tener este ADR aprobado pero la funcionalidad postergada es que el día del demo el stock colgado sea visible.
- Definir umbrales concretos:
  - `PURGE_INTERVAL_SECONDS`: cada cuánto corre el job (sugerido: 60s).
  - TTL de órdenes en estado pre-`PENDING` (sugerido: 5 min — la saga debería completarse en segundos).
  - TTL de órdenes en estado `PENDING` (sugerido: 15 min, alineado al doc original).
- Métricas operativas a exponer cuando se implemente: cantidad de órdenes purgadas por tick, latencia de la purga, fallas de `release` que requieren retry. Útil para detectar problemas antes del usuario.

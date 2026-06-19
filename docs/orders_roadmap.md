# Roadmap del Servicio de Órdenes

> Plan de qué construir en el servicio de Órdenes y en qué orden. De acá salen los **planes de implementación** detallados (uno por unidad de trabajo) cuando llega su momento.
>
> Este documento no entra en cómo se hace cada cosa (para eso está [orders_architecture_design.md](orders_architecture_design.md) y los [ADRs](adr/)). Acá enumeramos qué historias del enunciado cubre cada plan, qué se entrega, y qué necesita estar listo antes para empezar.

## 1. Propósito del documento

- Dar visibilidad del **alcance total** del servicio de Órdenes mapeado contra las historias del enunciado.
- Definir un **orden razonable de construcción** que respeta dependencias entre planes y permite ir entregando incrementos verificables.
- Servir como base para que, al arrancar cada plan, armemos su archivo detallado en `docs/plans/` (subtareas, tests, PRs concretos).

## 2. Vista general — planes de implementación

| Plan | Foco | Historias del enunciado | Puntos |
|---|---|---:|---:|
| **0** | Foundation (scaffolding mínimo del servicio) | — | — |
| **1** ✅ | Modelo de Órdenes + Estado y seguimiento | 12, 13 | 7 |
| **2** ✅ | Checkout (la historia grande) | 11 | 8 |
| **3** ✅ | Vistas de Vendedor | 16 | 3 |
| **4** ✅ | Admin y Métricas (correcciones post-rebase) | 20, 21 (parcial) | 7 |

**Total obligatorias cubiertas por el servicio de Órdenes: 25 pts** (de los 63 obligatorios del proyecto entero).

Las optativas que tocan Órdenes (34 cupón, 35 cancelar, 36 reembolso, 37 notificaciones) **no están en alcance actual** — se decidirá si se toman más adelante, junto con el resto del equipo (ver memo de equipo: 5 integrantes, 26 pts mínimos de optativas requeridas).

## 3. Detalle por plan

### Plan 0 — Foundation ✅ (completado)

> Plan detallado: [docs/plans/plan-0-foundation.md](plans/plan-0-foundation.md).

**Objetivo**
Dejar el servicio en pie con el esqueleto mínimo necesario para que los planes siguientes puedan construir features sin pelearse con setup. No agrega funcionalidad de negocio.

**Historias del enunciado cubiertas**
Ninguna directamente. Habilita todas las demás.

**Entregables**
- Dependency `UserDependency` que extrae los tres headers que propaga el Gateway: `X-User-ID` (Firebase UID), `X-User-Profile-ID` (profile_id) y `X-User-Role`. Wrappea los tres en un `User(user_id, profile_id, role)` con `is_admin()`.
- Endpoints `GET /livez` (sin DB) y `GET /readyz` (con `SELECT 1`) con la semántica separada que pide el enunciado — vinieron del clon de Profiles y se validan tal cual.
- Logger estructurado JSON, conftest con factory de DB de prueba, configuración de Alembic, pipeline CI — heredados del clon y validados sin cambios.
- Tests del dominio Profiles que rompen por el cambio de firma de `User` quedan **skipeados con `@pytest.mark.skip`** como referencia estructural (no se arreglan ni se borran).
- Cobertura mínima bajada temporalmente a 50% en el Makefile (volverá a 70% cuando código de Órdenes aterrice).

**Entregables que NO van en este plan** (decisiones tomadas en planning):
- Estructura de carpetas vacías para el dominio Órdenes → se crean en el Plan 1 cuando aparezca su test.
- Dependency `require_internal_service_auth` → **no se implementa en código**: la restricción service-to-service vive en Google Cloud Run + IAM a nivel de red (revisión de D7).
- DB dedicada con nombre `bazaar_orders` → se mantiene `db` genérico, la separación ocurre a nivel deploy.

**Dependencias bloqueantes**
- Ninguna externa al servicio.

**Criterio de "Done"**
- `make test` corre en verde con cobertura ≥ 50% (umbral temporal).
- `make check` (formato + lint + typing) corre en verde.
- El CI pasa para la PR del plan.

---

### Plan 1 — Modelo de Órdenes + Estado y seguimiento ✅ (completado)

**Objetivo**
Persistir el modelo de dominio (Order, Fulfillment, OrderItem, OrderStatusHistory, FulfillmentStatusHistory) y exponer los endpoints de **lectura** y **avance manual de estado** que no dependen del flujo completo de checkout.

**Historias del enunciado cubiertas**
- **12 — Estado y seguimiento de orden** (5 pts).
- **13 — Historial de compras** (2 pts).

Cubre los CA de listado, detalle, historial de transiciones, confirmación de entrega por el comprador, y avance de estado por el vendedor.

**Entregables**
- Modelos SQLAlchemy: `Order`, `Fulfillment`, `OrderItem`, `OrderStatusHistory`, `FulfillmentStatusHistory`.
- Migración Alembic inicial con las tablas, enums (`OrderStatus`, `FulfillmentStatus`, `OrderActorType`, `FulfillmentActorType`) y partial unique index sobre `(buyer_id) WHERE status IN (...)`.
- Máquinas de estado en código (clase / módulo dedicado) con validación de transiciones permitidas.
- Endpoints:
  - `GET /orders/me`
  - `GET /orders/{order_id}`
  - `PUT /fulfillments/{fulfillment_id}/confirm-delivery`
  - `GET /fulfillments/{fulfillment_id}` (necesario para Plan 3 también, lo entregamos acá)
  - `PUT /fulfillments/{fulfillment_id}/status`
- Tests unitarios de la máquina de estados (transiciones permitidas/rechazadas) y de los services.
- Tests de routers (con DB de prueba) para los endpoints anteriores.
- Para poder probar sin checkout: una factory de tests que crea órdenes en estado arbitrario.

**Dependencias bloqueantes**
- Plan 0 completo.

**Criterio de "Done"**
- Los CA de las historias 12 y 13 pasan tests automáticos (al menos uno por CA).
- Coverage del nuevo código ≥ 70%.
- OpenAPI generado expone los nuevos endpoints.

**Notas**
- En este plan **todavía no hay flujo de checkout real**; las órdenes se crean a mano en tests. Esto desacopla la entrega del modelo de la entrega del checkout (más complejo).
- La decisión sobre si `Order.status = DELIVERED` se materializa o se deriva se resuelve acá (decisión abierta O5 del architecture design).

---

### Plan 2 — Checkout ✅ (completado)

**Objetivo**
Implementar el flujo completo de `POST /orders/checkout` con su saga interna y la integración a Productos, Pagos y Carrito.

**Historias del enunciado cubiertas**
- **11 — Checkout e inicio de pago** (8 pts).

Cubre los 7 CA de la historia, incluidos los de concurrencia (CA 4), idempotencia (CA 5) y dirección de entrega (CA 6 y 7).

**Entregables**
- Service `CheckoutService` que implementa la saga (`INITIATED → ... → PENDING`).
- Endpoint `POST /orders/checkout`.
- Endpoint interno `POST /internal/orders/{order_id}/payment-events` (callback de Pagos).
- Clients para Productos (`lock`, `release`), Pagos (`create_session`) y Carrito (`get_cart`, `clear_cart`).
- Manejo de errores upstream (mapeo a 409 / 502 según [sección 9.5 del architecture design](orders_architecture_design.md#95-manejo-de-errores)).
- Tests:
  - Unitarios del `CheckoutService` con clients mockeados, cubriendo cada estado de la saga y cada camino de error.
  - Tests del partial unique index para race condition simulada.
  - Tests del callback con casos de dedup (mismo `stripe_event_id` dos veces).
  - Integración: levantar Postgres real y verificar el flujo completo con stubs HTTP de los servicios externos.

**Dependencias bloqueantes**
- Plan 1 completo.
- Acuerdos contractuales (decisiones abiertas O2, O3, O4 del architecture design) con los equipos de Productos, Pagos y Carrito. **Estos contratos no están definidos al inicio del plan** y son trabajo de coordinación con los otros equipos. Mientras tanto se pueden mockear con stubs basados en lo que diga el architecture design.

**Criterio de "Done"**
- Los 7 CA de la historia 11 pasan tests automáticos.
- El reintento simulado (matar la request a mitad de camino) no duplica órdenes ni cobros (test E2E con stubs).
- Coverage ≥ 70%.

**Notas**
- Es el plan más grande y el más arriesgado. Conviene **dividir en sub-PRs**:
  - PR a: clients de Productos/Pagos/Carrito con tests de cada uno.
  - PR b: `CheckoutService` con la saga, sin endpoint todavía (solo invocable desde tests).
  - PR c: endpoint `POST /orders/checkout` cableando el service.
  - PR d: endpoint interno del callback de Pagos.

---

### Plan 3 — Vistas de Vendedor ✅ (completado)

**Objetivo**
Completar la vista del vendedor sobre sus ventas: listado paginado y filtros.

**Historias del enunciado cubiertas**
- **16 — Historial de ventas** (3 pts).

**Entregables**
- Endpoint `GET /sales/me` con paginación, filtro por estado, ordenamiento por fecha descendente.
- (Los endpoints `GET /fulfillments/{id}` y `PUT /fulfillments/{id}/status` ya están del Plan 1.)
- Tests de los CA de la historia 16.

**Dependencias bloqueantes**
- Plan 1 (para el modelo y los endpoints base de fulfillments).
- Plan 2 *no es estrictamente bloqueante* — los tests pueden crear órdenes en estado `CONFIRMED` directamente sin pasar por checkout real.

**Criterio de "Done"**
- Los 4 CA de la historia 16 pasan tests automáticos.
- Coverage ≥ 70%.

---

### Plan 4 — Admin y Métricas ✅ (completado)

**Objetivo**
Listado y detalle de órdenes desde el rol admin.

**Historias del enunciado cubiertas**
- **20 — Listar órdenes del sistema** (2 pts).

**Entregables**
- Endpoint `GET /admin/orders` con paginación, filtro por estado, búsqueda por ID.
- Endpoint `GET /admin/orders/{order_id}` con detalle completo (incluyendo historial de transiciones).
- Validación de rol admin (vía `X-User-Role`).
- Tests de los 4 CA de la historia (incluido el CA 4 de "solo lectura": el admin no puede modificar estados).

**Dependencias bloqueantes**
- Plan 1.

**Criterio de "Done"**
- Los 4 CA de la historia 20 pasan tests automáticos.
- Coverage ≥ 70%.

---

### Plan 5 — Métricas

**Objetivo**
Exponer datos agregados de órdenes para el servicio / panel de Métricas.

**Historias del enunciado cubiertas**
- **21 — Métricas del sistema** (5 pts, parcial — solo lo de órdenes).

Cubre los CA relacionados a órdenes: cantidad total y por estado (CA 2), monto transaccionado (CA 3), evolución temporal por período (CA 5: 7 / 30 / 90 días).

**Entregables**
- Decisión arquitectónica (en este plan): cómo Órdenes expone los agregados (endpoint pull `/internal/metrics/orders?from=...&to=...` consumido por el servicio de Métricas, o push de eventos a una cola). **Es la decisión abierta O6 del architecture design** — se cierra acá con un ADR adicional si es necesario.
- Implementación del mecanismo elegido.
- Tests.

**Dependencias bloqueantes**
- Plan 2 (para tener órdenes reales que agregar).
- Coordinación con el equipo de Métricas para el contrato.

**Criterio de "Done"**
- Los CA de la historia 21 relacionados a órdenes se cumplen end-to-end con el servicio de Métricas.
- Coverage ≥ 70%.

## 4. Matriz historia × plan (cobertura)

| Historia (#) | Plan |
|---|---|
| 11 — Checkout e inicio de pago | 2 |
| 12 — Estado y seguimiento de orden | 1 |
| 13 — Historial de compras | 1 |
| 16 — Historial de ventas | 3 |
| 20 — Listar órdenes del sistema | 4 |
| 21 — Métricas del sistema (parte órdenes) | 5 |

## 5. Reglas operativas

### 5.1 Cómo se divide en PRs

- **Un plan puede ser uno o varios PRs**, según tamaño. Plan 0 idealmente un PR. Plan 1 puede ser 2-3 (modelos + migración, services + tests, routers). Plan 2 idealmente 4 PRs (ver notas del plan).
- Cada PR debe ser **autocontenido y dejar CI verde**. Nada de PRs con "tests rotos, los arreglo en el siguiente".
- Atomicidad: no mezclar features no relacionadas en un mismo PR (RNF del enunciado).

### 5.2 Cómo se trackea avance

- Cada PR referencia en el mensaje la historia del enunciado que está cubriendo (ej. `feat(orders): historia 13 - historial de compras (GET /orders/me)`).
- El backlog del proyecto refleja qué plan y qué subtarea está en progreso (donde el equipo trackee).
- El archivo del plan en `docs/plans/plan-<N>-<slug>.md` mantiene los checkboxes de Progreso al día — sirve para que cualquier integrante (humano o agente) vea el estado actual de un vistazo.

## 6. Out of scope / postergado

### 6.1 Optativas postergadas

Las siguientes historias optativas tocan Órdenes pero **no están en alcance actual**:

| # | Historia | Pts | Comentario |
|---|---|---:|---|
| 34 | Aplicar cupón en checkout | 3 | Requeriría modelar `coupon_code` y `discount_amount` en `Order`. |
| 35 | Cancelar orden | 3 | Endpoints de cancelación + restauración de stock. |
| 36 | Reembolso simulado al cancelar | 2 | Estados `REFUND_*` (ya reservados en el modelo) + integración con Pagos. |
| 37 | Notificación de cambio de estado | 5 | Emisión de eventos hacia Notificaciones. |

Si el equipo decide tomar alguna, se agrega como plan(es) adicional(es) en este roadmap.

### 6.2 Cleanup final del código clonado de Profiles ✅ (completado 2026-06-04)

Ejecutado en [plan-cleanup-profiles](plans/plan-cleanup-profiles.md). Se eliminó todo el código de dominio Profiles (router, service, repo, ORM model, schemas, storage, excepciones muertas), se limpiaron los routers mixtos (`admin_router`, `metrics_router`) y se alinearon los archivos de infraestructura compartida.

### 6.3 TTL job ✅ (completado 2026-06-05)

Implementado en [plan-ttl-pending-orders](plans/plan-ttl-pending-orders.md). Loop asyncio en el lifespan de FastAPI que cancela órdenes `PENDING` expiradas (`TTL_PENDING_SECONDS`, default 15 min), libera stock en Productos y usa `pg_try_advisory_lock` para operación correcta con múltiples réplicas. Si el release de stock falla, la orden queda en `PENDING` para reintento automático en el próximo tick.

### 6.4 Búsqueda por ID en listado admin ✅ (completado 2026-06-19)

Implementado en [plan-admin-order-search](plans/plan-admin-order-search.md). Cierra un gap del CA 1 de la historia 20 (Plan 4): `GET /admin/orders` ahora acepta `orderId` como filtro opcional por substring (no requiere el ID exacto), simétrico al filtro `status` ya existente.

### 6.5 Productos más vendidos ✅ (completado 2026-06-19)

Implementado en [plan-top-selling-products](plans/plan-top-selling-products.md). Cierra el CA 4 de la historia 21 (Plan 4 lo había dejado fuera de alcance como responsabilidad de Productos). Se revirtió esa asignación: Productos no tiene visibilidad de qué se vendió realmente, así que `GET /metrics/top-products` calcula el ranking 100% desde `order_items` de Órdenes (sin llamar a Productos — `title` ya queda guardado como snapshot al momento de la venta). Solo cuentan como "venta" las órdenes `CONFIRMED`, paginado igual que `/admin/orders`.

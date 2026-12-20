# Diseño del Servicio de Órdenes

> Documento maestro del servicio de Órdenes de la plataforma Bazaar. Describe **qué hace el servicio y cómo**.
> Las decisiones de diseño con peso arquitectónico viven en ADRs separados (ver sección [Referencias](#11-referencias)). Este documento se mantiene alineado con esos ADRs y debe actualizarse cuando uno cambie.

## 1. Propósito del documento

Sirve como punto de entrada para cualquier integrante del equipo que necesite entender el servicio de Órdenes: nuevos integrantes, integrantes de otros servicios que diseñan contratos con éste, o el propio equipo cuando vuelve al código después de un tiempo. El doc cubre las responsabilidades del servicio, su modelo de dominio, las máquinas de estado, los flujos clave y los contratos con otros servicios.

## 2. Responsabilidades del servicio

### 2.1 Qué hace

El servicio de Órdenes es el **orquestador del checkout y del ciclo de vida post-venta de una compra**:

- Toma el carrito de un comprador, valida disponibilidad de stock y orquesta el bloqueo en Productos.
- Crea la orden, solicita el link de pago a Pagos y devuelve al FRONT lo necesario para que el comprador complete el cobro.
- Recibe asíncronamente el resultado del pago vía un callback de Pagos y avanza el estado de la orden a `CONFIRMED` o `REJECTED`.
- Vacía el carrito tras una confirmación exitosa.
- Permite a cada vendedor avanzar el estado de su despacho (`PREPARING`, `SHIPPED` con código de seguimiento opcional).
- Permite al comprador confirmar la entrega (`DELIVERED`).
- Expone vistas para el comprador (sus órdenes), el vendedor (sus ventas) y el administrador (todas las órdenes del sistema).
- Provee al servicio de Métricas información agregada de órdenes (montos, estados, evolución temporal).

### 2.2 Qué delega a otros

| Responsabilidad | Servicio dueño |
|---|---|
| Identidad y autenticación del usuario | API Gateway (valida JWT de Firebase y propaga headers internos) |
| Persistencia de perfil del usuario / mapeo Firebase UID ↔ profile_id | Perfiles |
| Catálogo, atributos y stock disponible de productos | Productos |
| Lectura y mutación del carrito del comprador | Carrito |
| Sesión de cobro con el gateway externo (Stripe) y notificación de resultado | Pagos |
| Notificaciones push al comprador (cambios de estado) | Notificaciones *(historia optativa, no en alcance actual)* |
| Agregación visual de métricas en el backoffice | Métricas |

Órdenes **no** habla directamente con Stripe; toda interacción con el gateway pasa por Pagos.

## 3. Diagrama de contexto

### 3.1 Componentes externos al servicio

- **API Gateway** (entrada única para tráfico de clientes): valida tokens Firebase, propaga `X-User-ID` y `X-User-Role` a los servicios internos.
- **FRONT** (mobile React Native + backoffice React): consume la API de Órdenes a través del Gateway.
- **Pagos**: microservicio interno que orquesta sesiones Stripe Checkout y notifica resultados.
- **Productos**: microservicio interno dueño del stock.
- **Carrito**: microservicio interno dueño del carrito de cada comprador.
- **Perfiles**: microservicio interno dueño del `profile_id` (no se llama desde Órdenes en los flujos actuales, solo se referencia `profile_id` como identidad).
- **Stripe**: gateway de pagos externo, alcanzado únicamente por Pagos y por el FRONT.

### 3.2 Flujo de comunicación

Basado en el diagrama de `docs/image.png` y refinado a partir de las decisiones tomadas:

```
              [Gateway]
                 |
   FRONT --------+--------- Carrito
     |           |             ↑
     |           |             | (Órdenes consulta `ids-cant` durante el checkout
     |           |             |  y dispara vaciado tras CONFIRMED)
     ↓           |             |
   Stripe       Órdenes -----> Productos
     ↑           ↑    \         ↑   (lock / release — idempotentes por order_id;
     |           |     \        |    rollback en rojo si Pagos rechaza)
     |           |      \-----> |
     |  (callback de Pagos      |
     |   tras webhook Stripe)   |
     |           |              |
     |          Pagos ----------+
     +----------- (create session de Stripe;
                  link de pago vuelve a Órdenes y de ahí al FRONT)
```

Notas clave:

- El **webhook de Stripe entra a Pagos**, no a Órdenes. Órdenes recibe únicamente el callback interno de Pagos.
- La comunicación service-to-service (Pagos → Órdenes, Órdenes → Productos / Carrito / Pagos) **no pasa por el Gateway**. Va por la red interna entre servicios (presumiblemente Cloud Run service-to-service con ID tokens de Google — pendiente de confirmar con el equipo de infra).
- El FRONT redirige al usuario directamente al checkout de Stripe (flecha externa al backend).

## 4. Modelo de dominio

### 4.1 `Order` (cabecera consolidada)

Representa una intención de compra. Una `Order` se crea por cada checkout y agrupa todo lo que se va a pagar en una sola transacción de Stripe.

| Campo | Tipo | Nulo | Descripción |
|---|---|---|---|
| `id` | integer (PK, autoincrement) | no | Identificador de la orden. Sirve como idempotency key para llamadas a Productos y Pagos. |
| `buyer_id` | string (index) | no | `profile_id` del comprador (no Firebase UID, ver sección 9.1). |
| `total_amount` | numeric | no | Monto total a abonar. |
| `status` | enum `OrderStatus` | no | Estado actual de la orden. Ver sección 5.1. |
| `shipping_address` | string | no | Dirección física de entrega (requerida por H11 CA 6/7). |
| `created_at` | timestamp | no | |
| `updated_at` | timestamp | no | |

> **Campos eliminados** (decisión de sesión 2026-05-30): `billing_info` (Stripe/Pagos maneja datos de pago), `receiver_name` (no requerido por el enunciado), `payment_session_id` (Pagos lo gestiona internamente — nos llama con `order_id`), `payment_link` (Pagos es idempotente por `order_id`; el FRONT obtiene el link via `POST /orders/checkout` que retoma el estado existente).

**Decisión**: ver [ADR-001](adr/ADR-001-order-consolidada-fulfillment-por-seller.md) por qué es consolidada en lugar de una orden por vendedor.

### 4.2 `Fulfillment` (registro de despacho por vendedor)

Representa el estado de despacho de un vendedor dentro de una `Order`. Es la **unidad logística**: el registro de qué está haciendo el vendedor para entregar su parte de la orden. Hay un `Fulfillment` por cada vendedor que participa.

Se crea cuando la `Order` pasa a `CONFIRMED` (no antes — durante el checkout no hay trabajo para el vendedor todavía).

Los items que le corresponden a este fulfillment se obtienen dinámicamente: `ORDER_ITEMS WHERE order_id = F.order_id AND seller_id = F.seller_id`.

| Campo | Tipo | Nulo | Descripción |
|---|---|---|---|
| `id` | integer (PK, autoincrement) | no | |
| `order_id` | integer (FK orders.id) | no | |
| `seller_id` | string (index) | no | `profile_id` del vendedor. |
| `status` | enum `FulfillmentStatus` | no | Ver sección 5.2. Empieza en `CONFIRMED`. |
| `tracking_code` | string | sí | Ingresado por el vendedor al pasar a `SHIPPED`. |
| `created_at` | timestamp | no | |
| `updated_at` | timestamp | no | |

### 4.3 `OrderItem`

Item unitario de la orden. Cuelga de `Order` (no de `Fulfillment`). Se crea al inicio del checkout (estado `INITIATED`) para congelar precio y cantidad desde el primer momento.

El `seller_id` en el item permite determinar qué Fulfillment le corresponde una vez que la orden es confirmada.

| Campo | Tipo | Nulo | Descripción |
|---|---|---|---|
| `id` | integer (PK, autoincrement) | no | |
| `order_id` | integer (FK orders.id) | no | Cuelga de la Order, no del Fulfillment. |
| `seller_id` | string | no | A qué vendedor pertenece este item. |
| `product_id` | string | no | Referencia al producto en Productos. |
| `title` | string | no | Snapshot del nombre al momento de la venta. |
| `quantity` | integer | no | |
| `unit_price` | numeric | no | Snapshot del precio al momento de la venta. |

### 4.4 `OrderStatusHistory` (transiciones de Order)

Tabla append-only que registra cada transición del `Order.status`.

| Campo | Tipo | Nulo | Descripción |
|---|---|---|---|
| `id` | integer (PK, autoincrement) | no | |
| `order_id` | integer (FK orders.id) | no | |
| `from_status` | string | sí | NULL en el evento de creación inicial. |
| `to_status` | string | no | |
| `actor_type` | enum (`payment_service`, `system_ttl_job`, `buyer`, `admin`, `order_service`) | no | |
| `actor_id` | string | sí | `profile_id` cuando actor es `buyer` o `admin`. NULL cuando actor es un servicio. |
| `created_at` | timestamp | no | |

> **Campos eliminados** (2026-05-30): `reason` (sin CA en el enunciado), `metadata` JSONB (la deduplicación del callback de Pagos usa business-state — ver sección 6.2 — no `stripe_event_id` en metadata).

### 4.5 `FulfillmentStatusHistory` (transiciones de Fulfillment)

Tabla append-only paralela para las transiciones de `Fulfillment.status`.

| Campo | Tipo | Nulo | Descripción |
|---|---|---|---|
| `id` | integer (PK, autoincrement) | no | |
| `fulfillment_id` | integer (FK fulfillments.id) | no | |
| `from_status` | string | sí | |
| `to_status` | string | no | |
| `actor_type` | enum (`seller`, `buyer`) | no | |
| `actor_id` | string | no | `profile_id`. |
| `created_at` | timestamp | no | |

> **Campo eliminado** (2026-05-30): `metadata` JSONB — el `tracking_code` vive exclusivamente en `Fulfillment.tracking_code`.

Las dos tablas de historia están separadas porque las dos máquinas de estado (Order y Fulfillment) viven en planos distintos. Para mostrar el detalle de una orden al comprador (CA 1 de "Estado y seguimiento") se hacen dos queries y se mergean por `created_at`.

### 4.6 Diagrama ER (textual)

```
Order 1 ─── N OrderItem          (items creados al inicio del checkout, precio congelado)
  │           (seller_id)
  │
  ├── N Fulfillment               (creados al CONFIRMED, uno por seller_id)
  │       │
  │       └─── 1 N FulfillmentStatusHistory
  │
  └─── 1 N OrderStatusHistory
```

El link Fulfillment ↔ OrderItem es conceptual (no FK): `OrderItem WHERE order_id = F.order_id AND seller_id = F.seller_id`.

## 5. Máquinas de estado

### 5.1 `Order.status`

```
                       (saga interna, no expuesta al FRONT)
[creación]
   ↓
INITIATED
   ↓
STOCK_LOCK_PENDING ←──── (reintento del POST /orders/checkout)
   ↓
STOCK_LOCKED
   ↓
PAYMENT_LINK_PENDING
   ↓
PENDING ─────────────────────────────┐ (estado expuesto al FRONT desde aquí)
   │                                  │
   ├──→ CONFIRMED                     │
   │      │                           │
   │      ├──→ CANCELLED *            │
   │      │       │                   │
   │      │       └──→ REFUND_IN_PROGRESS * ──→ REFUND_PROCESSED *
   │      └──→ (Order.DELIVERED, derivado de todos los Fulfillment en DELIVERED)
   │
   └──→ REJECTED (incluye rollback automático por falla de lock/pago, y sesión de Stripe vencida)
```

Nota: desde [ADR-005](adr/ADR-005-checkout-sin-resume.md) (2026-06-21) ya no existe transición `PENDING → CANCELLED` — se eliminó la cancelación manual y el TTL job. El único estado terminal alcanzable desde `PENDING` sin pasar por Pagos es `REJECTED`.

`*` = transiciones de historias optativas (35, 36) que **no implementaremos en el alcance actual**, pero los estados están reservados en el modelo porque el enunciado lo exige (CA "Estado y seguimiento de orden").

Estados internos de la saga (`INITIATED`, `STOCK_LOCK_PENDING`, `STOCK_LOCKED`, `PAYMENT_LINK_PENDING`) **no se exponen** en la API pública. El FRONT solo conoce desde `PENDING` en adelante.

Decisión: ver [ADR-003](adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md).

### 5.2 `Fulfillment.status`

```
CONFIRMED ─────→ PREPARING ─────→ SHIPPED ─────→ DELIVERED
                  (seller)        (seller +     (buyer confirma)
                                   tracking
                                   opcional)
```

El `Fulfillment` se crea en estado `CONFIRMED` cuando la `Order` pasa a `CONFIRMED` (no antes). Cancelaciones de fulfillment quedan fuera del alcance actual (parte de optativa 35).

## 6. Flujos clave

### 6.1 Checkout

**Actualizado por [ADR-005](adr/ADR-005-checkout-sin-resume.md) (2026-06-21)** — ya no hay resume ni estados intermedios; el resto de esta sección queda como referencia histórica salvo lo siguiente:

`POST /orders/checkout` con el `X-User-ID` del comprador **siempre crea una orden nueva**, sin buscar ninguna orden activa previa (no existe el concepto de "orden activa única" — un buyer puede tener varias `PENDING` simultáneas, hasta `MAX_PENDING_ORDERS_PER_BUYER`):

1. Leer el carrito del comprador llamando a Carrito.
2. Crear `Order` en `PENDING` + `OrderItem` por cada item del carrito (snapshot de `seller_id`, precio y título).
3. Llamar a Productos `lock(order_id, items)`. Si falla (conflicto o error), rechazar la orden (`REJECTED`) y devolver el error — no hay reintento automático sobre la misma orden.
4. Llamar a Pagos `create_session(order_id, total, ...)`. Si falla, liberar el stock, rechazar la orden (`REJECTED`) y devolver el error.
5. Devolver al FRONT `{order_id, payment_link}`.

Para retomar el pago de una orden `PENDING` ya existente (sin tocar stock), el FRONT usa `POST /orders/{order_id}/checkout`. Las llamadas a Productos y Pagos son idempotentes por `order_id` ([ADR-002](adr/ADR-002-stock-decremento-duro-con-rollback-explicito.md)).

### 6.2 Callback de Pagos

`POST /internal/orders/{order_id}/payment-events` (autenticado service-to-service).

Body esperado (a confirmar con equipo de Pagos):

```json
{
  "event_id": "evt_stripe_or_pagos_internal_id",
  "outcome": "CONFIRMED" | "REJECTED",
  "payment_intent_id": "pi_...",
  "metadata": { ... }
}
```

1. **Deduplicación por business-state**: si la `Order` ya está en `CONFIRMED` o `REJECTED`, responder `200 OK` sin hacer nada (no-op idempotente). El path del `order_id` en la URL identifica la orden directamente.
2. **Validación**: la `Order` está en `PENDING`. Si no, ver punto anterior.
3. **Aplicar transición**:
   - Si `CONFIRMED`: crear un `Fulfillment` por cada `seller_id` distinto en los `OrderItems` de la orden (con `status=CONFIRMED`), llamar a Carrito para vaciar el carrito del comprador.
   - Si `REJECTED`: llamar a Productos `release(order_id)`.
4. Registrar la transición en `OrderStatusHistory` con `actor_type=payment_service`.

### 6.3 Confirm-delivery del comprador

`PUT /fulfillments/{fulfillment_id}/confirm-delivery`.

1. Validar que la `Order` del fulfillment pertenece al `X-User-ID` (autorización).
2. Validar que `Fulfillment.status == SHIPPED`.
3. Transicionar a `DELIVERED` y registrar en `FulfillmentStatusHistory` con `actor_type=buyer`.
4. `Order.display_status()` devuelve `DELIVERED` on-the-fly cuando todos los fulfillments están en `DELIVERED`. `Order.status` nunca persiste `DELIVERED`. Decisión cerrada (O5).

### 6.4 Avance de estado por el seller

`PUT /fulfillments/{fulfillment_id}/status` con body `{to_status: "PREPARING" | "SHIPPED", tracking_code?: "..."}`.

1. Validar que `Fulfillment.seller_id == X-User-ID`.
2. Validar transición permitida (`CONFIRMED→PREPARING`, `PREPARING→SHIPPED`).
3. Si `to_status == SHIPPED`, persistir `tracking_code` (opcional).
4. Registrar en `FulfillmentStatusHistory` con `actor_type=seller`.

### 6.5 TTL de PENDING

**Eliminado por [ADR-005](adr/ADR-005-checkout-sin-resume.md) (2026-06-21)**. Ya no hay TTL job propio — Pagos notifica el vencimiento de la sesión de Stripe reusando el callback existente (`result: "REJECTED"`), que ya libera el stock y rechaza la orden. Ver [ADR-004](adr/ADR-004-ttl-pending-asyncio-lifespan.md) (superseded) para referencia histórica del diseño descartado.

## 7. Contratos con otros servicios

### 7.1 Carrito

- **`GET /carts/me`** (consumido durante checkout): devuelve los items del carrito del `X-User-ID`.
- **`DELETE /carts/me`** (consumido tras `CONFIRMED`): vacía el carrito del comprador.

(Endpoints exactos a acordar con el equipo de Carrito.)

### 7.2 Productos

- **`POST /products/stock-locks`** (o equivalente) con body `{order_id, items: [{product_id, quantity}]}` — idempotente por `order_id`.
- **`DELETE /products/stock-locks/{order_id}`** — idempotente; no-op si nunca se bloqueó o ya se liberó.

Detalle del contrato y razón de la elección en [ADR-002](adr/ADR-002-stock-decremento-duro-con-rollback-explicito.md).

### 7.3 Pagos

- **`POST /payments/sessions`** con body `{order_id, amount, currency, ...}` — idempotente por `order_id` (devuelve la misma sesión Stripe si ya fue creada).
- **Callback inverso**: Pagos llama a Órdenes en `POST /internal/orders/{order_id}/payment-events` con el resultado.

### 7.4 Pendientes (no en alcance actual)

- **Métricas**: cómo Órdenes expone agregados para la historia 21 (endpoint pull `/internal/metrics/orders`, push de eventos a una cola, etc.). Decisión al arrancar Bloque 5 del roadmap.
- **Notificaciones**: cómo se dispara la notificación de cambio de estado (historia optativa 37). Fuera de alcance.

## 8. API del servicio

Los endpoints se sirven **sin prefijo `/api/v1/`** (decisión [D11](.) — paths simples). Si el Gateway necesita exponerlos bajo `/api/v1/orders/...`, hace path rewriting.

### 8.1 Comprador

| Verbo + Path | Descripción |
|---|---|
| `POST /orders/checkout` | Inicia checkout. Siempre crea una orden nueva. Devuelve `{order_id, payment_link}`. |
| `POST /orders/{order_id}/checkout` | Reintenta el pago de una orden `PENDING` propia (solo llama a Pagos, no toca stock). |
| `GET /orders/me` | Lista mis órdenes (paginado, filtro por estado). |
| `GET /orders/{order_id}` | Detalle de una orden (autorización valida `buyer_id == X-User-ID`). |
| `PUT /fulfillments/{fulfillment_id}/confirm-delivery` | Confirmar entrega de un fulfillment (`SHIPPED → DELIVERED`). |

### 8.2 Vendedor

| Verbo + Path | Descripción |
|---|---|
| `GET /sales/me` | Lista mis ventas = fulfillments donde `seller_id == X-User-ID`. |
| `GET /fulfillments/{fulfillment_id}` | Detalle de un fulfillment (validación `seller_id == X-User-ID`). |
| `PUT /fulfillments/{fulfillment_id}/prepare` | Avanza `CONFIRMED → PREPARING`. Sin body. |
| `PUT /fulfillments/{fulfillment_id}/ship` | Avanza `PREPARING → SHIPPED`. Body opcional `{"trackingCode": "..."}`. |

### 8.3 Admin

| Verbo + Path | Descripción |
|---|---|
| `GET /admin/orders` | Listado paginado con filtros. |
| `GET /admin/orders/{order_id}` | Detalle completo. |

### 8.4 Sistema (internos, service-to-service)

| Verbo + Path | Descripción |
|---|---|
| `POST /internal/orders/{order_id}/payment-events` | Callback de Pagos con `CONFIRMED` / `REJECTED`. |

### 8.5 Operaciones

| Verbo + Path | Descripción |
|---|---|
| `GET /livez` | Liveness — el proceso responde. Sin tocar dependencias externas. |
| `GET /readyz` | Readiness — verifica que la DB es alcanzable. |

## 9. Aspectos transversales

### 9.1 Identidad

El Gateway valida el token de Firebase y propaga tres headers al servicio:

- `X-User-ID`: Firebase UID del usuario autenticado.
- `X-User-Profile-ID`: `profile_id` del servicio de Perfiles (el ID interno del usuario en el ecosistema Bazaar). **Para Órdenes, `buyer_id` y `seller_id` son este valor**, no el Firebase UID.
- `X-User-Role`: rol del usuario (`customer` / `admin`). Órdenes lo usa para autorizar endpoints `/admin/...`.

Órdenes **no valida el JWT** — confía en los headers propagados por el Gateway. La dependencia FastAPI `UserDependency` ([app/api/dependencies/user.py](../app/api/dependencies/user.py)) extrae los tres y construye el objeto `User(user_id, profile_id, role)`.

### 9.2 Autenticación service-to-service

Los endpoints `/internal/...` **no pasan por el Gateway**. La restricción de quién puede llamarlos vive a nivel de red en Google Cloud Run (IAM) — **no se implementa ningún Bearer token ni dependency de verificación en el código de Órdenes**. En desarrollo local los endpoints internos quedan accesibles sin token.

Los clientes HTTP que Órdenes usa para llamar a otros servicios (Cart, Productos, Pagos) tampoco envían Bearer token — la seguridad la garantiza la red interna de Cloud Run.

### 9.3 Idempotencia (resumen)

Hay **tres capas** de idempotencia, cada una con su responsabilidad:

| Capa | Mecanismo |
|---|---|
| **Órdenes**: doble POST /checkout del mismo user | Saga con estado persistido + partial unique index sobre `buyer_id`. Ver [ADR-003](adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md). |
| **Órdenes → Productos** y **Órdenes → Pagos** | `order_id` como idempotency key natural. |
| **Pagos → Stripe** | Idempotency keys de Stripe, manejadas internamente por Pagos. |
| **Pagos → Órdenes (callback)** | Dedup por business-state: si Order ya está `CONFIRMED` o `REJECTED`, el callback es no-op `200 OK`. |

### 9.4 Observabilidad

- **Logs estructurados** en JSON, con niveles configurables (`error`, `warn`, `info`, `debug`).
- **Trace / correlation ID**: propagado en headers (`X-Request-ID` o `traceparent` según lo que defina el Gateway), incluido en cada log.
- **Healthchecks**: `/livez` y `/readyz` con semánticas separadas (no compartir lógica).
- **Métricas Prometheus** *(a definir)*: latencia y tasa de error por endpoint, edad de órdenes `PENDING` (para detectar sesiones de Pagos que nunca notifican vencimiento), cantidad de releases de stock por minuto.

### 9.5 Manejo de errores

Códigos HTTP propuestos por tipo de error:

| Tipo | HTTP | Cuándo |
|---|---|---|
| Validación de input | 400 | Body inválido, campos faltantes. |
| Falta de autenticación | 401 | Headers de identidad ausentes/inválidos. |
| Autorización | 403 | El user no es dueño del recurso. |
| Recurso no encontrado | 404 | Orden / fulfillment inexistente. |
| Conflicto de estado | 409 | Transición inválida; buyer alcanzó el tope de órdenes `PENDING` simultáneas. |
| Stock insuficiente | 409 | Productos rechazó el `lock`. |
| Falla upstream | 502 | Pagos / Productos / Carrito no responden. |
| Error interno | 500 | Cualquier otro. |

El cuerpo de error sigue un schema común (heredado del repo clonado de Profiles si el formato sirve, o definido nuevo).

## 10. Decisiones abiertas

| # | Decisión | Por qué está abierta |
|---|---|---|
| O1 | Mecanismo exacto de auth service-to-service (Cloud Run ID tokens vs otro) | El usuario lo describió como "configuración de Google" sin certeza fina. Confirmar con el equipo de infra. |
| O2 | Contrato exacto con Productos para `lock` / `release` (paths, formato de body) | Acordar con el equipo de Productos. |
| O3 | Contrato exacto con Pagos para `create_session` y formato del callback | Acordar con el equipo de Pagos. |
| O4 | Contrato con Carrito (paths para leer y vaciar) | Acordar con el equipo de Carrito. |
| ~~O5~~ | ~~`Order.status = DELIVERED` ¿se materializa o se deriva?~~ | **Cerrada** (2026-05-30): derivada on-the-fly en `Order.display_status()`. `Order.status` nunca persiste `DELIVERED`. |
| O6 | Cómo Órdenes expone agregados al servicio de Métricas | Decidir al arrancar Bloque 5. |
| O7 | Formato exacto del error response (heredar de Profiles vs nuevo) | Decidir al arrancar Bloque 0. |

## 11. Referencias

### ADRs

- [ADR-001 — Order consolidada con Fulfillment por seller](adr/ADR-001-order-consolidada-fulfillment-por-seller.md)
- [ADR-002 — Stock con decremento duro y rollback explícito](adr/ADR-002-stock-decremento-duro-con-rollback-explicito.md)
- [ADR-003 — Idempotencia del checkout vía saga con estado persistido](adr/ADR-003-idempotencia-checkout-saga-estado-persistido.md)
- [ADR-004 — TTL de órdenes PENDING vía asyncio + lifespan](adr/ADR-004-ttl-pending-asyncio-lifespan.md)

### Otros documentos

- [Enunciado del TP Bazaar](enunciado.md)
- [Roadmap del servicio de Órdenes](orders_roadmap.md)
- [Diagrama de contexto (imagen original)](image.png)

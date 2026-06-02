# ADR-001: Order consolidada con Fulfillment por seller

- **Status**: Accepted
- **Date**: 2026-05-26

## Context

El enunciado de Bazaar permite que un carrito contenga productos de múltiples vendedores, y deja al equipo la decisión de si el checkout genera una **única orden consolidada** o **una orden por vendedor**. Pide explícitamente que la decisión quede documentada en un ADR.

Los actores involucrados tienen unidades de trabajo naturales que entran en tensión:

- **Comprador**: hizo "una compra", espera ver una orden, un pago, un total y un seguimiento global.
- **Vendedor**: despacha "lo suyo" de manera independiente de lo que hagan otros vendedores que compartieron el carrito.
- **Pagos / Stripe**: una sesión de checkout corresponde a un cobro.

Adicionalmente, el enunciado define el siguiente flujo de estados para una orden: `pendiente_pago → confirmada → en_preparación → enviada → entregada`, con `tracking_code` opcional al pasar a "enviada". Ese ciclo aplica naturalmente al despacho de un vendedor (un tracking, un evento de envío), no al de varios.

El criterio de aceptación CA 2 de "Historial de ventas" describe el detalle de una venta como: *"los items de sus productos en esa orden, nombre del comprador, dirección de entrega, **total parcial** y estado actual"*. El concepto de "total parcial" sugiere que la orden contiene más datos que los del vendedor — implícitamente confirma que el dominio piensa la orden como una entidad mayor que la vista del vendedor.

## Decision

Adoptamos un **modelo de dos niveles**:

- **`Order`** es la cabecera consolidada de la compra. Hay **una `Order` por checkout** (un pago, una sesión de Stripe, una idempotency key, un `buyer_id`, una dirección de entrega).
- **`Fulfillment`** representa el despacho de los items de un único vendedor dentro de una Order. Hay **un `Fulfillment` por vendedor** que participa en la Order.
- **`OrderItem`** cuelga de `Fulfillment` (no de Order directamente), porque cada item pertenece al despacho de un vendedor.

La máquina de estados se distribuye entre los dos niveles:

- **`Order.status`** maneja el ciclo de **pago / global**: `PENDING → CONFIRMED / REJECTED`, más los estados de cancelación y reembolso del enunciado (`CANCELLED`, `REFUND_IN_PROGRESS`, `REFUND_PROCESSED`) cuando se implementen.
- **`Fulfillment.status`** maneja el ciclo de **despacho del vendedor**: `PREPARING → SHIPPED → DELIVERED`. El `tracking_code` vive en `Fulfillment`.

La transición a `DELIVERED` a nivel `Order` es **derivada**: la Order se considera entregada cuando todos sus Fulfillment están en estado `DELIVERED`.

## Alternatives considered

### Alternativa A — Una sola Order con `status` a nivel de `OrderItem`

Suprimir la entidad intermedia y dejar el estado de fulfillment item por item.

- **Por qué se descartó**: produce redundancia (todos los items de un mismo vendedor comparten `status`, `tracking_code`, `shipped_at`) y obliga a hacer updates masivos para "marcar todos los items del seller X como enviados". La integridad de "todos los items del seller deben estar en el mismo estado de despacho" queda como invariante implícita en lugar de explícita en el modelo.

### Alternativa B — Una `Order` por vendedor

Dividir el carrito en N órdenes (una por seller) al hacer checkout.

- **Por qué se descartó**: 1 checkout → N órdenes obliga a una de tres cosas, todas incómodas:
  - Generar N sesiones de Stripe distintas (el comprador paga varias veces, mala UX).
  - Una sola sesión de Stripe que internamente referencia N órdenes — para lo cual necesitamos una entidad contenedora "Checkout" o "Bundle" arriba de las Orders, llegando a un modelo de dos niveles equivalente al adoptado pero con peor naming.
  - Stripe Connect con split payments, demasiado complejo para el alcance del TP.
- Adicionalmente, la idempotencia se vuelve confusa (¿una idempotency key por order o por checkout?).

## Consequences

### Positivas

- Una transacción de pago corresponde a una entidad (`Order`) — Pagos, Stripe y la conciliación contable son simples.
- El comprador ve "una compra = una orden" en su historial.
- El vendedor tiene un mini-ciclo de vida limpio sobre su `Fulfillment`, independiente del avance de otros vendedores.
- El `tracking_code` por `Fulfillment` mapea uno a uno con la realidad operativa (un seller, un despacho, un tracking).
- El "total parcial" del CA 2 de "Historial de ventas" se calcula trivialmente sumando los `OrderItem` del `Fulfillment`.
- La cancelación parcial a futuro (cancelar el despacho de un solo seller) es natural en este modelo.

### Negativas

- Una entidad más en el modelo (`Fulfillment`), con su propia máquina de estados y su propia tabla de historial (`FulfillmentStatusHistory`).
- La transición a `DELIVERED` a nivel `Order` es derivada, no almacenada. Hay que cuidar que el cálculo sea consistente (preferimos derivarlo on-the-fly o materializar con un trigger / lógica de servicio que se ejecute al pasar el último fulfillment a `DELIVERED`).
- Las queries del comprador (detalle de la orden con historial completo) requieren join + merge de dos tablas de historial. Para volúmenes esperados (<30 eventos por orden) es trivial pero hay que tenerlo en cuenta.

### Riesgos / TODOs

- Definir si `Order.status` materializa el `DELIVERED` (con riesgo de desincronización) o lo deriva (con costo de cómputo). Decisión pendiente al implementar.
- Endpoints de seller razonan sobre `Fulfillment`, no sobre `Order`. Esto debe quedar claro en el doc de arquitectura para evitar que se exponga `order_id` al seller cuando lo que necesita es `fulfillment_id`.

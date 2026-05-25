# Diseño del Servicio de Órdenes

Este documento detalla el alcance, entidades y endpoints que se implementarán para el microservicio de **Órdenes** (Bazaar).

## 1. Responsabilidades del Servicio

El servicio de órdenes será el orquestador principal del proceso de *checkout* y el ciclo de vida post-venta de una compra. 
Se delegará a sistemas externos o a otros microservicios (Pagos, Carrito, Productos, Perfiles) la lógica que escapa al seguimiento específico de la orden.

### Flujo de Vida de una Orden
1. El usuario inicia el checkout. Se verifica que no posea una orden pendiente `PENDING` (límite de una concurrente).
2. Se consulta el contenido del **Carrito**.
3. Se bloquea el stock en el microservicio de **Productos**.
4. Se crea la orden en estado `PENDING`.
5. Se solicita el link de pago al servicio de **Pagos**.
6. Asíncronamente (Webhook), el sistema de Pagos notifica la confirmación o el rechazo de la orden.
   - Si se aprueba: Se actualiza a `CONFIRMED` y se vacía el carrito.
   - Si se rechaza: Se cancela la orden, pasando a `REJECTED`, y se solicita a Productos que libere el stock.
7. El **vendedor** puede consultar las órdenes en las que sus productos están involucrados y avanzar su estado a `PREPARING`, `SHIPPED` (estableciendo un código de envío), y finalmente el comprador/sistema a `DELIVERED`.

---

## 2. Entidades de Dominio (Modelos de Base de Datos)

Se utilizará PostgreSQL con SQLAlchemy (mapeado de tipos en Python).

### 2.1 Orden (`Order`)
Representa la intención de compra y agrupa los ítems pagados en una única transacción.

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `id` | `UUID / String (PK)` | Identificador único de la orden. |
| `buyer_id` | `String (Index)` | ID del usuario que realiza la compra. |
| `total_amount` | `Float` | Monto total a abonar. |
| `status` | `Enum` | Estado actual de la orden. Valores posibles listados abajo. |
| `shipping_address`| `String` | Dirección física de entrega de la compra. |
| `receiver_name` | `String` | Nombre de la persona autorizada a recibir el envío. |
| `billing_info` | `String` | Información fiscal o facturación (DNI, CUIT, etc). |
| `tracking_code` | `String (Nullable)` | Número de guía externo asigando por el vendedor tras el despacho. |
| `created_at` | `DateTime` | Timestamp de creación. |
| `updated_at` | `DateTime` | Timestamp de última modificación. |

**Estados Válidos (Enum `OrderStatus`):**
- `PENDING`: Pendiente de confirmación de pago (genera TTL).
- `CONFIRMED`: Pago del gateway aprobado y stock asegurado.
- `PREPARING`: El vendedor está armando el pedido.
- `SHIPPED`: El vendedor despachó el pedido.
- `DELIVERED`: Entregada en destino (permite realizar reviews).
- `REJECTED`: Pago rechazado.
- `CANCELLED`: Cancelada tempranamente por el comprador o vendedor.
- `REFUND_IN_PROGRESS`: (Opcional - Proceso de devolución de dinero).
- `REFUND_PROCESSED`: (Opcional - Devolución completada).

### 2.2 Item de Orden (`OrderItem`)
Representa cada producto unitario que forma parte de la Orden.

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `id` | `UUID / Integer (PK)` | Identificador del ítem. |
| `order_id` | `UUID / String (FK)` | Relación con la cabecera de la Orden. |
| `product_id` | `String` | ID del producto original en su servicio. |
| `seller_id` | `String (Index)` | ID del vendedor. Vital para segmentar vistas por vendedor. |
| `title` | `String` | Nombre del producto en el momento de la venta. |
| `quantity` | `Integer` | Cantidad comprada. |
| `unit_price` | `Float` | Precio por el cual se abonó cada unidad. |

---

## 3. Endpoints (APIs)

Se utilizará la convención REST recomendada y pactada con los métodos HTTP correspondientes, agrupados por su funcionalidad:

### Comprador (Buyer)
- `POST /api/v1/orders/checkout/me`
  - Inicia la orden integrando Carrito, devolviendo un link o error de stock.
- `GET /api/v1/orders/me`
  - Devuelve el historial de compras del usuario autenticado (paginado/filtrado).
- `GET /api/v1/orders/me/{order_id}`
  - Devuelve todo el detalle (con el desglose de `OrderItems`) de una orden del usuario actual.
- `PUT /api/v1/orders/me/{order_id}/cancel`
  - Permite al comprador arrepentirse cancelando la orden (solo válido en estados iniciales).

### Vendedor (Seller)
- `GET /api/v1/sales/me`
  - Devuelve un historial de las **ventas** realizadas agrupando todos los ítems propios del vendedor, inclusive en carritos compartidos.
- `PUT /api/v1/sales/me/{order_id}`
  - El vendedor utiliza esto para actualizar el estado del servicio: cambiarlo a `PREPARING`, pasarlo a `SHIPPED` y adjuntar en el request el `tracking_code`.

### Internos / Sistema (Webhook)
- `PUT /api/v1/internal/orders/{order_id}`
  - Recibe el evento asíncrono desde el servicio de Pagos notificando que Stripe resolvió el cargo informando si derivó en `CONFIRMED` o `REJECTED`. 

---

## 4. Resolución de Concurrencia y Edge Cases
- **TTL de órdenes pendientes:** Existirá un mecanismo (Worker/Cron) para purgar / cancelar órdenes en estado `PENDING` superiores a cierto tiempo (ej: 15 minutos). Esto permite liberal el *lock* del stock si el usuario abandonó la ventana del Gateway.
- **Idempotencia:** Si un usuario intenta volver a realizar `POST /checkout/me` teniendo una orden `PENDING` pasada del límite, se procederá a purgarla síncronamente antes de general la nueva tentativa.
- **Limpieza del carrito:** El carrito sólo se vacía cuando Pagos responde internamente con la confirmación de pago `CONFIRMED` en el Endpoint interno. No se vacía el carrito si la compra es rechazada.
from dataclasses import dataclass
from enum import StrEnum


@dataclass(frozen=True)
class OrderNotificationTemplate:
    title: str
    body_template: str


class OrderTag(StrEnum):
    # Order status transitions
    CONFIRMED = "CONFIRMED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"
    PREPARING = "PREPARING"
    SHIPPED = "SHIPPED"


ORDER_TEMPLATES: dict[OrderTag, OrderNotificationTemplate] = {
    OrderTag.CONFIRMED: OrderNotificationTemplate(
        title="Orden confirmada",
        body_template="Tu orden #{order_id} fue confirmada. Pronto comenzará la preparación",
    ),
    OrderTag.REJECTED: OrderNotificationTemplate(
        title="Orden rechazada",
        body_template="Tu orden #{order_id} fue rechazada por el vendedor",
    ),
    OrderTag.CANCELLED: OrderNotificationTemplate(
        title="Cancelamiento de orden",
        body_template="Tu orden #{order_id} fue cancelada. Ingresa para mas informacion",
    ),
    OrderTag.PREPARING: OrderNotificationTemplate(
        title="Preparando tu pedido",
        body_template="Tu orden #{order_id} está siendo preparada",
    ),
    OrderTag.SHIPPED: OrderNotificationTemplate(
        title="Pedido en camino",
        body_template="Tu orden #{order_id} está en camino. ¡Ya casi llega!",
    ),
}

from pydantic import BaseModel

from app.services.models.order_notification_tag import OrderTag


class OrderNotificationRequest(BaseModel):
    tag: OrderTag
    orderId: str
    profileId: int

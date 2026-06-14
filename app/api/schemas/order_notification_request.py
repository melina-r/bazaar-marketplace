from pydantic import BaseModel


class OrderNotificationRequest(BaseModel):
    tag: str
    orderId: str
    profileId: str

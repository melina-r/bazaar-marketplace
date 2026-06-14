from fastapi import APIRouter, status

from app.api.schemas.order_notification_request import OrderNotificationRequest

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.post("/orders", status_code=status.HTTP_204_NO_CONTENT)
def send_order_notification(body: OrderNotificationRequest) -> None:
    pass

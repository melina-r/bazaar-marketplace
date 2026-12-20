from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.schemas.order_notification_request import OrderNotificationRequest
from app.services.expo_push_service import send_expo_notifications
from app.services.order_notification_service import OrderNotificationService

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.post("/orders", status_code=status.HTTP_204_NO_CONTENT)
def send_order_notification(
    body: OrderNotificationRequest,
    db: DBSessionDependency,
) -> None:
    messages = OrderNotificationService(db).build_messages(body.tag, body.orderId, body.profileId)
    send_expo_notifications(messages, db)

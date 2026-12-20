from exponent_server_sdk import PushMessage
from sqlalchemy.orm import Session

from app.repositories.device_token_repository import DeviceTokenRepository
from app.services.models.order_notification_tag import ORDER_TEMPLATES, OrderTag


class OrderNotificationService:
    def __init__(self, db_session: Session) -> None:
        self._repo = DeviceTokenRepository(db_session)

    def build_messages(self, tag: OrderTag, order_id: str, profile_id: int) -> list[PushMessage]:
        tokens = self._repo.get_push_tokens_by_profile_id(profile_id)
        if not tokens:
            return []

        template = ORDER_TEMPLATES[tag]
        return [
            PushMessage(
                to=token,
                title=template.title,
                body=template.body_template.format(order_id=order_id),
                data={"type": tag.value, "orderId": order_id},
                sound="default",
                channel_id="orders",
            )
            for token in tokens
        ]

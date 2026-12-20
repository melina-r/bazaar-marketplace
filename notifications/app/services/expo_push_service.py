import logging

from exponent_server_sdk import DeviceNotRegisteredError, PushClient, PushMessage, PushTicketError
from sqlalchemy.orm import Session

from app.repositories.device_token_repository import DeviceTokenRepository

logger = logging.getLogger(__name__)


def send_expo_notifications(messages: list[PushMessage], db_session: Session) -> None:
    if not messages:
        logger.info("No messages to send")
        return

    logger.info("Sending %d push notification(s)...", len(messages))
    client = PushClient()

    try:
        responses = client.publish_multiple(messages)
    except Exception as exc:
        logger.error("Failed to reach Expo push service: %s", exc)
        return

    repo = DeviceTokenRepository(db_session)
    for response in responses:
        token = response.push_message.to
        logger.info("Ticket: %s → %s", response.status, token)
        try:
            response.validate_response()
        except DeviceNotRegisteredError:
            logger.warning("Stale token removed: %s", token)
            repo.delete_by_token(token)
        except PushTicketError as exc:
            logger.error("Push ticket error for token %s: %s", token, exc)

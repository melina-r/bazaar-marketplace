import logging

from exponent_server_sdk import DeviceNotRegisteredError, PushClient, PushMessage, PushTicketError

logger = logging.getLogger(__name__)


def send_expo_notifications(messages: list[PushMessage]) -> None:
    if not messages:
        print("No messages to send")
        return

    print(f"Sending {len(messages)} push notification(s)...")
    client = PushClient()
    responses = client.publish_multiple(messages)
    for response in responses:
        print(f"Ticket: {response.status} → {response.push_message.to}")
        try:
            response.validate_response()
        except DeviceNotRegisteredError:
            logger.warning("Device not registered for token: %s", response.push_message.to)
        except PushTicketError as exc:
            logger.error("Push ticket error for token %s: %s", response.push_message.to, exc)

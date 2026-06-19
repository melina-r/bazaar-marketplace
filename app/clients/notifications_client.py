import logging

import httpx

from app.clients.auth_headers import authorize
from app.clients.google_id_token_provider import GoogleIdTokenProvider

logger = logging.getLogger(__name__)


class NotificationsClient:
    def __init__(
        self,
        base_url: str,
        timeout_seconds: float,
        id_token_provider: GoogleIdTokenProvider,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._id_token_provider = id_token_provider

    def send_order_notification(self, order_id: int, profile_id: str, tag: str) -> None:
        url = f"{self._base_url}/notifications/orders"
        try:
            body = {
                "orderId": str(order_id),
                "profileId": profile_id,
                "tag": tag,
            }
            response = httpx.post(
                url,
                json=body,
                headers=authorize(
                    self._id_token_provider, self._base_url, {}, "notifications service"
                ),
                timeout=self._timeout_seconds,
            )
            if response.is_error:
                logger.warning(
                    "Notifications service returned status %s for order %s",
                    response.status_code,
                    order_id,
                )
        except Exception as exc:
            logger.warning("Could not send notification for order %s: %s", order_id, exc)

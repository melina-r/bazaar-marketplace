import json

import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.notifications_client import NotificationsClient


class TestNotificationsClient:
    # ====================== SET UP ====================== #

    _BASE_URL = "http://notifications-service:8080"
    _NOTIFICATION_URL = f"{_BASE_URL}/notifications/orders"

    def _client(self) -> NotificationsClient:
        return NotificationsClient(
            base_url=self._BASE_URL,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )

    # ====================== TESTS - send_order_notification ====================== #

    def test_send_order_notification_sends_post_with_exact_body(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._NOTIFICATION_URL, method="POST", status_code=204)

        self._client().send_order_notification(order_id=42, profile_id="1", tag="CONFIRMED")

        request = httpx_mock.get_requests(url=self._NOTIFICATION_URL, method="POST")[0]
        assert str(request.url) == self._NOTIFICATION_URL
        assert json.loads(request.content) == {
            "orderId": "42",
            "profileId": 1,
            "tag": "CONFIRMED",
        }

    def test_send_order_notification_does_not_raise_on_500(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._NOTIFICATION_URL, method="POST", status_code=500)

        self._client().send_order_notification(order_id=42, profile_id="1", tag="CONFIRMED")

    def test_send_order_notification_does_not_raise_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"), url=self._NOTIFICATION_URL, method="POST"
        )

        self._client().send_order_notification(order_id=42, profile_id="1", tag="CONFIRMED")

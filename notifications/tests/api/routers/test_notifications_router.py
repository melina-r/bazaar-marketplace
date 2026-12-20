from collections.abc import Generator
from unittest.mock import MagicMock, patch

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.services.device_token_service import DeviceTokenService


class TestNotificationsRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def mock_expo_push(self) -> Generator[MagicMock, None, None]:
        with patch("app.api.routers.notifications_router.send_expo_notifications") as mock:
            self._mock_send_expo = mock
            yield mock

    # ====================== ACCESSING ====================== #

    def _profile_id(self) -> int:
        return 7

    def _order_id(self) -> str:
        return "order-abc-123"

    def _push_token(self) -> str:
        return "ExponentPushToken[aaaa1111]"

    def _valid_payload(self, tag: str = "CONFIRMED") -> dict:
        return {
            "tag": tag,
            "orderId": self._order_id(),
            "profileId": self._profile_id(),
        }

    # ====================== TESTS - SEND ORDER NOTIFICATION ====================== #

    def test_send_order_notification_returns_204(self, api_client: TestClient) -> None:
        response = api_client.post("/notifications/orders", json=self._valid_payload())

        assert response.status_code == status.HTTP_204_NO_CONTENT

    def test_send_order_notification_returns_empty_body(self, api_client: TestClient) -> None:
        response = api_client.post("/notifications/orders", json=self._valid_payload())

        assert response.content == b""

    def test_send_order_notification_calls_expo_with_messages(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        DeviceTokenService(db_session).register(self._profile_id(), self._push_token())

        api_client.post("/notifications/orders", json=self._valid_payload())

        self._mock_send_expo.assert_called_once()
        messages_arg = self._mock_send_expo.call_args[0][0]
        assert len(messages_arg) == 1
        assert messages_arg[0].to == self._push_token()

    def test_send_order_notification_passes_empty_list_when_no_tokens(
        self, api_client: TestClient
    ) -> None:
        api_client.post("/notifications/orders", json=self._valid_payload())

        self._mock_send_expo.assert_called_once()
        messages_arg = self._mock_send_expo.call_args[0][0]
        assert messages_arg == []

    @pytest.mark.parametrize("tag", ["CONFIRMED", "REJECTED", "CANCELLED", "PREPARING", "SHIPPED"])
    def test_send_order_notification_accepts_all_valid_tags(
        self, api_client: TestClient, tag: str
    ) -> None:
        response = api_client.post("/notifications/orders", json=self._valid_payload(tag=tag))

        assert response.status_code == status.HTTP_204_NO_CONTENT

    def test_send_order_notification_invalid_tag_returns_400(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/notifications/orders",
            json={
                "tag": "INVALID_TAG",
                "orderId": self._order_id(),
                "profileId": self._profile_id(),
            },
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_send_order_notification_missing_fields_returns_400(
        self, api_client: TestClient
    ) -> None:
        response = api_client.post("/notifications/orders", json={})

        assert response.status_code == status.HTTP_400_BAD_REQUEST

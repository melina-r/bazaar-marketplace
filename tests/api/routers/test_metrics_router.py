from collections.abc import Callable
from datetime import datetime, timedelta

import pytest
from fastapi import status
from fastapi.testclient import TestClient

from tests.conftest import APPLICATION_URL
from tests.test_resources.response_builders.cart_api import CartAPIResponseBuilder
from tests.test_resources.response_builders.notifications_api import NotificationsAPIResponseBuilder
from tests.test_resources.response_builders.payments_api import PaymentsAPIResponseBuilder
from tests.test_resources.response_builders.products_api import (
    ProductsAPIResponseBuilder,
)

WIDE_RANGE = "startDate=2000-01-01T00:00:00&endDate=2999-12-31T00:00:00"


class TestOrderMetricsRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(
        self,
        cart_api: CartAPIResponseBuilder,
        products_api: ProductsAPIResponseBuilder,
        payments_api: PaymentsAPIResponseBuilder,
        notifications_api: NotificationsAPIResponseBuilder,
        api_client: TestClient,
    ) -> None:
        self._cart_api = cart_api
        self._products_api = products_api
        self._payments_api = payments_api
        self._client = api_client

    # ====================== HELPERS ====================== #

    def _buyer_headers(self, profile_id: str = "buyer_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "customer",
        }

    def _admin_headers(self, profile_id: str = "admin_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "admin",
        }

    def _confirmed_order_id(self, mock_cart_clear: Callable, buyer_id: str = "buyer_001") -> int:
        resp = self._client.post(
            "/orders/checkout",
            json={
                "shippingAddress": "Av. Corrientes 1234, CABA",
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._buyer_headers(buyer_id),
        )
        order_id: int = resp.json()["orderId"]
        mock_cart_clear()
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json={"eventId": "setup", "result": "CONFIRMED"},
        )
        return order_id

    # ====================== TESTS - GET /metrics/orders ====================== #

    def test_get_order_metrics_returns_200_with_aggregates(self, mock_cart_clear: Callable) -> None:
        self._confirmed_order_id(mock_cart_clear)
        today = datetime.now()
        start_date = (today - timedelta(days=1)).isoformat()
        end_date = (today + timedelta(days=1)).isoformat()
        query = f"startDate={start_date}&endDate={end_date}&interval=daily"

        response = self._client.get(f"/metrics/orders?{query}", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/metrics/orders?{query}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "totalOrdersOverall": 1,
            "ordersByStatus": {"CONFIRMED": 1},
            "ordersByInterval": {today.date().isoformat(): 1},
            "totalAmountTransacted": response.json()["totalAmountTransacted"],
        }
        assert response.json()["totalAmountTransacted"] is not None

    def test_get_order_metrics_returns_403_when_not_admin(self) -> None:
        response = self._client.get(
            f"/metrics/orders?{WIDE_RANGE}&interval=daily", headers=self._buyer_headers()
        )

        assert response.url == f"{APPLICATION_URL}/metrics/orders?{WIDE_RANGE}&interval=daily"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": "/metrics/orders",
        }

    def test_get_order_metrics_returns_400_when_start_date_missing(self) -> None:
        response = self._client.get(
            "/metrics/orders?endDate=2999-12-31T00:00:00&interval=daily",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/metrics/orders",
        }
        assert response.json()["detail"] is not None

    def test_get_order_metrics_returns_400_when_interval_missing(self) -> None:
        response = self._client.get(
            f"/metrics/orders?{WIDE_RANGE}",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/metrics/orders",
        }
        assert "interval" in response.json()["detail"]

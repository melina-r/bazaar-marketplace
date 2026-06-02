from collections.abc import Callable

import pytest
from fastapi import status
from fastapi.testclient import TestClient

from tests.conftest import APPLICATION_URL
from tests.test_resources.response_builders.cart_api import CartAPIResponseBuilder
from tests.test_resources.response_builders.payments_api import PaymentsAPIResponseBuilder
from tests.test_resources.response_builders.products_stock_api import (
    ProductsStockAPIResponseBuilder,
)


class TestInternalRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(
        self,
        cart_api: CartAPIResponseBuilder,
        products_api: ProductsStockAPIResponseBuilder,
        payments_api: PaymentsAPIResponseBuilder,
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

    def _pending_order_id(self) -> int:
        response = self._client.post(
            "/orders/checkout",
            json={
                "shippingAddress": "Av. Corrientes 1234, CABA",
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._buyer_headers(),
        )
        assert response.status_code == status.HTTP_200_OK
        return response.json()["orderId"]  # type: ignore[no-any-return]

    def _callback_body(self, result: str, event_id: str = "evt-001") -> dict:
        return {"eventId": event_id, "result": result}

    # ====================== TESTS - POST /internal/orders/{id}/payment-callback ====================== #  # noqa: E501

    def test_post_payment_callback_confirmed_returns_200_and_order_is_confirmed(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()

        response = self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("CONFIRMED"),
        )

        assert response.url == f"{APPLICATION_URL}/internal/orders/{order_id}/payment-callback"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {}

        order_response = self._client.get(f"/orders/{order_id}", headers=self._buyer_headers())
        assert order_response.json()["status"] == "CONFIRMED"

    def test_post_payment_callback_rejected_returns_200_and_stock_is_released(
        self, mock_stock_release: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id)

        response = self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("REJECTED"),
        )

        assert response.url == f"{APPLICATION_URL}/internal/orders/{order_id}/payment-callback"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {}
        # pytest_httpx verifica al teardown que DELETE stock-locks/{order_id} fue llamado

    def test_post_payment_callback_rejected_and_order_is_rejected(
        self, mock_stock_release: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id)

        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("REJECTED"),
        )

        order_response = self._client.get(f"/orders/{order_id}", headers=self._buyer_headers())
        assert order_response.json()["status"] == "REJECTED"

    def test_post_payment_callback_is_idempotent_when_already_confirmed(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("CONFIRMED", event_id="evt-001"),
        )

        response = self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("CONFIRMED", event_id="evt-002"),
        )

        assert response.url == f"{APPLICATION_URL}/internal/orders/{order_id}/payment-callback"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {}

    def test_post_payment_callback_returns_404_when_order_not_found(self) -> None:
        response = self._client.post(
            "/internal/orders/9999/payment-callback",
            json=self._callback_body("CONFIRMED"),
        )

        assert response.url == f"{APPLICATION_URL}/internal/orders/9999/payment-callback"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": response.json()["detail"],
            "instance": "/internal/orders/9999/payment-callback",
        }
        assert response.json()["detail"] is not None

    def test_post_payment_callback_returns_502_when_cart_unavailable(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear(status_code=500)

        response = self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("CONFIRMED"),
        )

        assert response.url == f"{APPLICATION_URL}/internal/orders/{order_id}/payment-callback"
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Gateway",
            "status": status.HTTP_502_BAD_GATEWAY,
            "detail": response.json()["detail"],
            "instance": f"/internal/orders/{order_id}/payment-callback",
        }
        assert response.json()["detail"] is not None

    def test_post_payment_callback_returns_502_when_products_unavailable(
        self, mock_stock_release: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id, status_code=500)

        response = self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("REJECTED"),
        )

        assert response.url == f"{APPLICATION_URL}/internal/orders/{order_id}/payment-callback"
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Gateway",
            "status": status.HTTP_502_BAD_GATEWAY,
            "detail": response.json()["detail"],
            "instance": f"/internal/orders/{order_id}/payment-callback",
        }
        assert response.json()["detail"] is not None

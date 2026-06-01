from collections.abc import Callable

import pytest
from fastapi import status
from fastapi.testclient import TestClient

from app.clients.models.cart_item import CartItem
from tests.conftest import APPLICATION_URL


class TestInternalRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, api_client: TestClient) -> None:
        self._client = api_client

    # ====================== HELPERS ====================== #

    def _buyer_headers(self, profile_id: str = "buyer_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "customer",
        }

    def _a_cart_item(self) -> CartItem:
        return CartItem(
            product_id="7",
            seller_id="seller_001",
            title="Remera manga corta",
            quantity=2,
            unit_price=75.00,
        )

    def _pending_order_id(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> int:
        mock_cart_get([self._a_cart_item()])
        mock_stock_lock()
        mock_payments_create_session()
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
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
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
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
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
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_stock_release(order_id)

        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json=self._callback_body("REJECTED"),
        )

        order_response = self._client.get(f"/orders/{order_id}", headers=self._buyer_headers())
        assert order_response.json()["status"] == "REJECTED"

    def test_post_payment_callback_is_idempotent_when_already_confirmed(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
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
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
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
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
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

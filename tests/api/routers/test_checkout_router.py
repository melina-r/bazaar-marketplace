from collections.abc import Callable

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from app.api.config.environment_configuration import environment_configuration
from app.clients.models.cart_item import CartItem
from tests.conftest import APPLICATION_URL


class TestCheckoutRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, api_client: TestClient) -> None:
        self._client = api_client

    # ====================== HELPERS ====================== #

    def _auth_headers(self, profile_id: str = "buyer_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "customer",
        }

    def _checkout_body(
        self,
        shipping_address: str = "Av. Corrientes 1234, CABA",
        success_url: str = "https://example.com/success",
        cancel_url: str = "https://example.com/cancel",
    ) -> dict:
        return {
            "shippingAddress": shipping_address,
            "successUrl": success_url,
            "cancelUrl": cancel_url,
        }

    def _a_cart_item(self) -> CartItem:
        return CartItem(
            product_id="7",
            seller_id="seller_001",
            title="Remera manga corta",
            quantity=2,
            unit_price=75.00,
        )

    # ====================== TESTS - POST /orders/checkout ====================== #

    def test_post_checkout_returns_200_with_order_id_and_payment_link(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        payment_url = "https://checkout.stripe.com/pay/test"
        mock_cart_get([self._a_cart_item()])
        mock_stock_lock()
        mock_payments_create_session(payment_url=payment_url)

        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "orderId": response.json()["orderId"],
            "paymentLink": payment_url,
        }
        assert isinstance(response.json()["orderId"], int)

    def test_post_checkout_returns_409_when_stock_insufficient(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
    ) -> None:
        mock_cart_get([self._a_cart_item()])
        mock_stock_lock(status_code=409)

        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": response.json()["detail"],
            "instance": "/orders/checkout",
        }
        assert response.json()["detail"] is not None

    def test_post_checkout_returns_502_when_cart_unavailable(
        self,
        mock_cart_get: Callable,
    ) -> None:
        mock_cart_get([], status_code=500)

        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Gateway",
            "status": status.HTTP_502_BAD_GATEWAY,
            "detail": response.json()["detail"],
            "instance": "/orders/checkout",
        }
        assert response.json()["detail"] is not None

    def test_post_checkout_returns_502_when_products_returns_500(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
    ) -> None:
        mock_cart_get([self._a_cart_item()])
        mock_stock_lock(status_code=500)

        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Gateway",
            "status": status.HTTP_502_BAD_GATEWAY,
            "detail": response.json()["detail"],
            "instance": "/orders/checkout",
        }
        assert response.json()["detail"] is not None

    def test_post_checkout_returns_502_when_payments_unavailable_and_stock_is_not_released(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        httpx_mock: HTTPXMock,
    ) -> None:
        mock_cart_get([self._a_cart_item()])
        mock_stock_lock()
        mock_payments_create_session(status_code=500)

        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.headers["Content-Type"] == "application/problem+json"
        stock_locks_release_url = (
            f"{environment_configuration.products_service_url}/internal/products/stock-locks/"
        )
        delete_requests = [
            req
            for req in httpx_mock.get_requests()
            if req.method == "DELETE" and str(req.url).startswith(stock_locks_release_url)
        ]
        assert len(delete_requests) == 0

    def test_post_checkout_returns_400_when_shipping_address_missing(self) -> None:
        response = self._client.post(
            "/orders/checkout",
            json={
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/orders/checkout",
        }
        assert "shippingAddress" in response.json()["detail"]

    def test_post_checkout_returns_400_when_shipping_address_empty(self) -> None:
        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(shipping_address=""),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/orders/checkout",
        }
        assert response.json()["detail"] is not None

    def test_post_checkout_returns_400_when_user_profile_id_header_missing(self) -> None:
        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers={"X-User-ID": "uid_buyer", "X-User-Role": "customer"},
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Profile-ID: Field required",
            "instance": "/orders/checkout",
        }

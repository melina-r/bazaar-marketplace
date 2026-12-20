import re

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from app.api.config.environment_configuration import environment_configuration
from tests.conftest import APPLICATION_URL
from tests.test_resources.response_builders.cart_api import CartAPIResponseBuilder
from tests.test_resources.response_builders.payments_api import PaymentsAPIResponseBuilder
from tests.test_resources.response_builders.products_api import (
    ProductsAPIResponseBuilder,
)


class TestCheckoutRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(
        self,
        cart_api: CartAPIResponseBuilder,
        products_api: ProductsAPIResponseBuilder,
        payments_api: PaymentsAPIResponseBuilder,
        api_client: TestClient,
    ) -> None:
        self._cart_api = cart_api
        self._products_api = products_api
        self._payments_api = payments_api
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

    # ====================== TESTS - POST /orders/checkout ====================== #

    def test_post_checkout_returns_200_with_order_id_and_payment_link(self) -> None:
        payment_url = "https://checkout.stripe.com/pay/test"
        self._payments_api.configure(payment_url=payment_url)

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

    def test_post_checkout_returns_409_when_stock_insufficient(self) -> None:
        self._products_api.configure_lock(status_code=409)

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
            "detail": "Insufficient stock",
            "instance": "/orders/checkout",
        }

    def test_post_checkout_returns_502_when_cart_unavailable(self) -> None:
        self._cart_api.configure(status_code=500)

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
            "detail": "Cart service returned status 500",
            "instance": "/orders/checkout",
        }

    def test_post_checkout_returns_502_when_products_returns_500(self) -> None:
        self._products_api.configure_lock(status_code=500)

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
            "detail": "Products service returned status 500",
            "instance": "/orders/checkout",
        }

    def test_post_checkout_returns_502_when_payments_unavailable_and_releases_stock(
        self, httpx_mock: HTTPXMock
    ) -> None:
        self._payments_api.configure(status_code=500)
        stock_locks_release_url = (
            f"{environment_configuration.products_service_url}/internal/products/stock-locks/"
        )
        httpx_mock.add_response(
            url=re.compile(self._products_api.release_url_pattern()),
            method="DELETE",
            status_code=204,
        )

        response = self._client.post(
            "/orders/checkout",
            json=self._checkout_body(),
            headers=self._auth_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/orders/checkout"
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert response.headers["Content-Type"] == "application/problem+json"
        delete_requests = [
            req
            for req in httpx_mock.get_requests()
            if req.method == "DELETE" and str(req.url).startswith(stock_locks_release_url)
        ]
        assert len(delete_requests) == 1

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
        assert "shippingAddress" in response.json()["detail"]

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

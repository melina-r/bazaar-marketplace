from collections.abc import Callable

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
from tests.test_resources.response_builders.profiles_api import ProfilesAPIResponseBuilder


class TestSalesRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(
        self,
        cart_api: CartAPIResponseBuilder,
        products_api: ProductsAPIResponseBuilder,
        payments_api: PaymentsAPIResponseBuilder,
        profiles_api: ProfilesAPIResponseBuilder,
        notifications_api: NotificationsAPIResponseBuilder,
        api_client: TestClient,
    ) -> None:
        self._cart_api = cart_api
        self._products_api = products_api
        self._payments_api = payments_api
        self._profiles_api = profiles_api
        self._client = api_client

    # ====================== HELPERS ====================== #

    def _seller_id(self) -> str:
        return "seller_001"

    def _other_seller_id(self) -> str:
        return "seller_002"

    def _buyer_id(self, n: int = 1) -> str:
        return f"buyer_00{n}"

    def _seller_headers(self) -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{self._seller_id()}",
            "X-User-Profile-ID": self._seller_id(),
            "X-User-Role": "customer",
        }

    def _buyer_headers(self, buyer_id: str | None = None) -> dict[str, str]:
        profile_id = buyer_id or self._buyer_id()
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "customer",
        }

    def _confirmed_sale_for(
        self,
        mock_cart_clear: Callable,
        buyer_id: str | None = None,
    ) -> int:
        buyer_id = buyer_id or self._buyer_id()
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
            json={"result": "CONFIRMED"},
        )
        order_resp = self._client.get(f"/orders/{order_id}", headers=self._buyer_headers(buyer_id))
        return int(
            next(
                f["id"]
                for f in order_resp.json()["fulfillments"]
                if f["sellerId"] == self._seller_id()
            )
        )

    def _deliver(self, fulfillment_id: int, buyer_id: str | None = None) -> None:
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship", headers=self._seller_headers(), json={}
        )
        self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery",
            headers=self._buyer_headers(buyer_id),
        )

    # ====================== TESTS - GET /sales/me ====================== #

    def test_list_my_sales_returns_paged_list_ordered_by_date_desc(
        self, mock_cart_clear: Callable
    ) -> None:
        first_id = self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        second_id = self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))

        response = self._client.get("/sales/me", headers=self._seller_headers())

        assert response.url == f"{APPLICATION_URL}/sales/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": second_id,
                    "orderId": response.json()["data"][0]["orderId"],
                    "buyerId": self._buyer_id(2),
                    "status": "CONFIRMED",
                    "trackingCode": None,
                    "shippingAddress": "Av. Corrientes 1234, CABA",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "createdAt": response.json()["data"][0]["createdAt"],
                    "updatedAt": response.json()["data"][0]["updatedAt"],
                },
                {
                    "id": first_id,
                    "orderId": response.json()["data"][1]["orderId"],
                    "buyerId": self._buyer_id(1),
                    "status": "CONFIRMED",
                    "trackingCode": None,
                    "shippingAddress": "Av. Corrientes 1234, CABA",
                    "totalAmount": response.json()["data"][1]["totalAmount"],
                    "createdAt": response.json()["data"][1]["createdAt"],
                    "updatedAt": response.json()["data"][1]["updatedAt"],
                },
            ],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 2,
                "totalPages": 1,
                "hasMore": False,
            },
        }
        assert response.json()["data"][0]["totalAmount"] is not None
        assert response.json()["data"][1]["totalAmount"] is not None

    def test_list_my_sales_filters_by_status(self, mock_cart_clear: Callable) -> None:
        confirmed_id = self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        preparing_id = self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))
        self._client.put(f"/fulfillments/{preparing_id}/prepare", headers=self._seller_headers())

        response = self._client.get(
            "/sales/me", params={"status": "CONFIRMED"}, headers=self._seller_headers()
        )

        assert response.url == f"{APPLICATION_URL}/sales/me?status=CONFIRMED"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": confirmed_id,
                    "orderId": response.json()["data"][0]["orderId"],
                    "buyerId": self._buyer_id(1),
                    "status": "CONFIRMED",
                    "trackingCode": None,
                    "shippingAddress": "Av. Corrientes 1234, CABA",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "createdAt": response.json()["data"][0]["createdAt"],
                    "updatedAt": response.json()["data"][0]["updatedAt"],
                }
            ],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 1,
                "totalPages": 1,
                "hasMore": False,
            },
        }
        assert response.json()["data"][0]["totalAmount"] is not None

    def test_list_my_sales_returns_empty_list_when_no_sales(self) -> None:
        response = self._client.get("/sales/me", headers=self._seller_headers())

        assert response.url == f"{APPLICATION_URL}/sales/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 0,
                "totalPages": 0,
                "hasMore": False,
            },
        }

    # ====================== TESTS - GET /sales/{seller_id}/transactions-count ============= #

    def test_transactions_count_counts_only_delivered_sales(
        self, mock_cart_clear: Callable
    ) -> None:
        delivered_id = self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        self._deliver(delivered_id, buyer_id=self._buyer_id(1))
        self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))

        response = self._client.get(f"/sales/{self._seller_id()}/transactions-count")

        assert response.url == f"{APPLICATION_URL}/sales/{self._seller_id()}/transactions-count"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": {
                "sellerId": self._seller_id(),
                "transactionsCount": 1,
            }
        }

    def test_transactions_count_returns_zero_when_no_delivered_sales(
        self, mock_cart_clear: Callable
    ) -> None:
        self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))

        response = self._client.get(f"/sales/{self._seller_id()}/transactions-count")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "sellerId": self._seller_id(),
                "transactionsCount": 0,
            }
        }

    def test_transactions_count_is_public_and_zero_for_unknown_seller(self) -> None:
        response = self._client.get("/sales/unknown_seller/transactions-count")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "sellerId": "unknown_seller",
                "transactionsCount": 0,
            }
        }

    def test_list_my_sales_second_page(self, mock_cart_clear: Callable) -> None:
        first_id = self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))
        self._confirmed_sale_for(mock_cart_clear, buyer_id=self._buyer_id(3))

        response = self._client.get(
            "/sales/me", params={"page": 2, "pageSize": 2}, headers=self._seller_headers()
        )

        assert response.url == f"{APPLICATION_URL}/sales/me?page=2&pageSize=2"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": first_id,
                    "orderId": response.json()["data"][0]["orderId"],
                    "buyerId": self._buyer_id(1),
                    "status": "CONFIRMED",
                    "trackingCode": None,
                    "shippingAddress": "Av. Corrientes 1234, CABA",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "createdAt": response.json()["data"][0]["createdAt"],
                    "updatedAt": response.json()["data"][0]["updatedAt"],
                }
            ],
            "pagination": {
                "page": 2,
                "pageSize": 2,
                "total": 3,
                "totalPages": 2,
                "hasMore": False,
            },
        }
        assert response.json()["data"][0]["totalAmount"] is not None

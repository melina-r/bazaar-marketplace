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


class TestAdminRouter:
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

    def _seller_headers(self, seller_id: str = "seller_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{seller_id}",
            "X-User-Profile-ID": seller_id,
            "X-User-Role": "customer",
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
            json={"result": "CONFIRMED"},
        )
        return order_id

    def _rejected_order_id(self, mock_stock_release: Callable, buyer_id: str = "buyer_002") -> int:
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
        mock_stock_release(order_id)
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json={"result": "REJECTED"},
        )
        return order_id

    def _fulfillment_id_for(self, order_id: int, seller_id: str = "seller_001") -> int:
        resp = self._client.get(f"/admin/orders/{order_id}", headers=self._admin_headers())
        return int(next(f["id"] for f in resp.json()["fulfillments"] if f["sellerId"] == seller_id))

    # ====================== TESTS - GET /admin/orders ====================== #

    def test_admin_list_orders_returns_200_with_all_orders_across_buyers(
        self, mock_cart_clear: Callable, mock_stock_release: Callable
    ) -> None:
        self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        self._rejected_order_id(mock_stock_release, buyer_id="buyer_002")

        response = self._client.get("/admin/orders", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        data = response.json()["data"]
        assert response.json() == {
            "data": [
                {
                    "id": data[0]["id"],
                    "buyerId": data[0]["buyerId"],
                    "totalAmount": data[0]["totalAmount"],
                    "status": data[0]["status"],
                    "createdAt": data[0]["createdAt"],
                },
                {
                    "id": data[1]["id"],
                    "buyerId": data[1]["buyerId"],
                    "totalAmount": data[1]["totalAmount"],
                    "status": data[1]["status"],
                    "createdAt": data[1]["createdAt"],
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
        assert {order["buyerId"] for order in data} == {"buyer_001", "buyer_002"}
        assert {order["status"] for order in data} == {"CONFIRMED", "REJECTED"}
        assert all(order["totalAmount"] is not None for order in data)
        assert all(order["createdAt"] is not None for order in data)

    def test_admin_list_orders_filters_by_status(
        self, mock_cart_clear: Callable, mock_stock_release: Callable
    ) -> None:
        confirmed_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        self._rejected_order_id(mock_stock_release, buyer_id="buyer_002")

        response = self._client.get("/admin/orders?status=CONFIRMED", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders?status=CONFIRMED"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": confirmed_id,
                    "buyerId": "buyer_001",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "status": "CONFIRMED",
                    "createdAt": response.json()["data"][0]["createdAt"],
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
        assert response.json()["data"][0]["createdAt"] is not None

    def test_admin_list_orders_filters_by_delivered_status(self, mock_cart_clear: Callable) -> None:
        self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        delivered_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_002")
        fulfillment_id = self._fulfillment_id_for(delivered_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship", headers=self._seller_headers(), json={}
        )
        self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery",
            headers=self._buyer_headers(profile_id="buyer_002"),
        )

        response = self._client.get("/admin/orders?status=DELIVERED", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders?status=DELIVERED"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": delivered_id,
                    "buyerId": "buyer_002",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "status": "DELIVERED",
                    "createdAt": response.json()["data"][0]["createdAt"],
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

    def test_admin_list_orders_filters_by_confirmed_excludes_delivered(
        self, mock_cart_clear: Callable
    ) -> None:
        confirmed_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        delivered_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_002")
        fulfillment_id = self._fulfillment_id_for(delivered_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship", headers=self._seller_headers(), json={}
        )
        self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery",
            headers=self._buyer_headers(profile_id="buyer_002"),
        )

        response = self._client.get("/admin/orders?status=CONFIRMED", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders?status=CONFIRMED"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": confirmed_id,
                    "buyerId": "buyer_001",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "status": "CONFIRMED",
                    "createdAt": response.json()["data"][0]["createdAt"],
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

    def test_admin_list_orders_returns_403_when_not_admin(self) -> None:
        response = self._client.get("/admin/orders", headers=self._buyer_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": "/admin/orders",
        }

    def test_admin_list_orders_filters_by_order_id(
        self, mock_cart_clear: Callable, mock_stock_release: Callable
    ) -> None:
        confirmed_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        self._rejected_order_id(mock_stock_release, buyer_id="buyer_002")

        response = self._client.get(
            f"/admin/orders?orderId={confirmed_id}", headers=self._admin_headers()
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders?orderId={confirmed_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": confirmed_id,
                    "buyerId": "buyer_001",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "status": "CONFIRMED",
                    "createdAt": response.json()["data"][0]["createdAt"],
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

    def test_admin_list_orders_filters_by_order_id_returns_empty_when_not_found(
        self, mock_cart_clear: Callable
    ) -> None:
        self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")

        response = self._client.get("/admin/orders?orderId=999999", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders?orderId=999999"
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

    # ====================== TESTS - GET /admin/orders/{id} ====================== #

    def test_admin_get_order_returns_200_with_full_detail(self, mock_cart_clear: Callable) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_007")

        response = self._client.get(f"/admin/orders/{order_id}", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": order_id,
            "buyerId": "buyer_007",
            "totalAmount": response.json()["totalAmount"],
            "status": "CONFIRMED",
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
            "items": response.json()["items"],
            "fulfillments": response.json()["fulfillments"],
        }
        assert response.json()["totalAmount"] is not None
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None
        assert len(response.json()["items"]) == 1
        assert response.json()["items"][0]["sellerId"] == "seller_001"
        assert len(response.json()["fulfillments"]) == 1
        assert response.json()["fulfillments"][0]["sellerId"] == "seller_001"

    def test_admin_get_order_returns_404_when_does_not_exist(self) -> None:
        response = self._client.get("/admin/orders/9999", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Order 9999 not found",
            "instance": "/admin/orders/9999",
        }

    def test_admin_get_order_returns_403_when_not_admin(self, mock_cart_clear: Callable) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")

        response = self._client.get(
            f"/admin/orders/{order_id}", headers=self._buyer_headers("buyer_001")
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": f"/admin/orders/{order_id}",
        }

    # ====================== TESTS - GET /admin/orders/{id}/history ====================== #

    def test_admin_get_order_history_returns_200_with_merged_timeline(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear)
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())

        response = self._client.get(
            f"/admin/orders/{order_id}/history", headers=self._admin_headers()
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}/history"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "events": [
                {
                    "level": "fulfillment",
                    "fromStatus": "CONFIRMED",
                    "toStatus": "PREPARING",
                    "actorType": "seller",
                    "actorId": "seller_001",
                    "createdAt": response.json()["events"][0]["createdAt"],
                },
                {
                    "level": "order",
                    "fromStatus": "PENDING",
                    "toStatus": "CONFIRMED",
                    "actorType": "payment_service",
                    "actorId": None,
                    "createdAt": response.json()["events"][1]["createdAt"],
                },
            ]
        }
        assert response.json()["events"][0]["createdAt"] is not None
        assert response.json()["events"][1]["createdAt"] is not None

    def test_admin_get_order_history_returns_404_when_order_does_not_exist(self) -> None:
        response = self._client.get("/admin/orders/9999/history", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders/9999/history"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Order 9999 not found",
            "instance": "/admin/orders/9999/history",
        }

    def test_admin_get_order_history_returns_403_when_not_admin(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear)

        response = self._client.get(
            f"/admin/orders/{order_id}/history", headers=self._buyer_headers()
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}/history"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": f"/admin/orders/{order_id}/history",
        }

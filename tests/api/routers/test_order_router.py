from collections.abc import Callable

import pytest
from fastapi import status
from fastapi.testclient import TestClient

from app.clients.models.cart_item import CartItem
from tests.conftest import APPLICATION_URL


class TestOrderRouter:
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

    def _seller_headers(self, seller_id: str = "seller_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{seller_id}",
            "X-User-Profile-ID": seller_id,
            "X-User-Role": "customer",
        }

    def _a_cart_item(self, seller_id: str = "seller_001") -> CartItem:
        return CartItem(
            product_id="7",
            seller_id=seller_id,
            title="Remera manga corta",
            quantity=2,
            unit_price=75.0,
        )

    def _confirmed_order_id(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
        buyer_id: str = "buyer_001",
        cart_item: CartItem | None = None,
    ) -> int:
        mock_cart_get([cart_item or self._a_cart_item()])
        mock_stock_lock()
        mock_payments_create_session()
        resp = self._client.post(
            "/orders/checkout",
            json={
                "shippingAddress": "Av. Corrientes 1234, CABA",
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._auth_headers(buyer_id),
        )
        order_id: int = resp.json()["orderId"]
        mock_cart_clear()
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json={"eventId": "setup", "result": "CONFIRMED"},
        )
        return order_id

    def _rejected_order_id(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
        buyer_id: str = "buyer_001",
    ) -> int:
        mock_cart_get([self._a_cart_item()])
        mock_stock_lock()
        mock_payments_create_session()
        resp = self._client.post(
            "/orders/checkout",
            json={
                "shippingAddress": "Av. Corrientes 1234, CABA",
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._auth_headers(buyer_id),
        )
        order_id: int = resp.json()["orderId"]
        mock_stock_release(order_id)
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json={"eventId": "setup", "result": "REJECTED"},
        )
        return order_id

    def _fulfillment_id_for(self, order_id: int, seller_id: str = "seller_001") -> int:
        resp = self._client.get(f"/orders/{order_id}", headers=self._auth_headers())
        return int(next(f["id"] for f in resp.json()["fulfillments"] if f["sellerId"] == seller_id))

    # ====================== TESTS - GET /orders/me ====================== #

    def test_get_orders_me_returns_200_with_paginated_list(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )

        response = self._client.get("/orders/me", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": order_id,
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

    def test_get_orders_me_returns_correct_pagination_metadata(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
        mock_stock_release: Callable,
    ) -> None:
        self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        self._rejected_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_stock_release
        )

        response = self._client.get("/orders/me?page=1&pageSize=1", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me?page=1&pageSize=1"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [response.json()["data"][0]],
            "pagination": {
                "page": 1,
                "pageSize": 1,
                "total": 2,
                "totalPages": 2,
                "hasMore": True,
            },
        }
        assert len(response.json()["data"]) == 1

    def test_get_orders_me_supports_status_filter_query_param(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
        mock_stock_release: Callable,
    ) -> None:
        confirmed_id = self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        self._rejected_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_stock_release
        )

        response = self._client.get("/orders/me?status=CONFIRMED", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me?status=CONFIRMED"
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

    def test_get_orders_me_returns_400_when_status_query_param_is_invalid(self) -> None:
        response = self._client.get("/orders/me?status=INVALID", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me?status=INVALID"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/orders/me",
        }
        assert response.json()["detail"] is not None

    def test_get_orders_me_returns_400_when_user_profile_id_header_missing(self) -> None:
        response = self._client.get(
            "/orders/me",
            headers={"X-User-ID": "uid_buyer", "X-User-Role": "customer"},
        )

        assert response.url == f"{APPLICATION_URL}/orders/me"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Profile-ID: Field required",
            "instance": "/orders/me",
        }

    # ====================== TESTS - GET /orders/{id} ====================== #

    def test_get_order_by_id_returns_200_with_full_detail(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )

        response = self._client.get(f"/orders/{order_id}", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": order_id,
            "buyerId": "buyer_001",
            "totalAmount": response.json()["totalAmount"],
            "status": "CONFIRMED",
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
            "items": [
                {
                    "id": response.json()["items"][0]["id"],
                    "sellerId": "seller_001",
                    "productId": "7",
                    "title": "Remera manga corta",
                    "quantity": 2,
                    "unitPrice": response.json()["items"][0]["unitPrice"],
                }
            ],
            "fulfillments": [
                {
                    "id": response.json()["fulfillments"][0]["id"],
                    "sellerId": "seller_001",
                    "status": "CONFIRMED",
                    "trackingCode": None,
                    "createdAt": response.json()["fulfillments"][0]["createdAt"],
                    "updatedAt": response.json()["fulfillments"][0]["updatedAt"],
                }
            ],
        }
        assert response.json()["totalAmount"] is not None
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_get_order_by_id_returns_404_when_does_not_exist(self) -> None:
        response = self._client.get("/orders/9999", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Order 9999 not found",
            "instance": "/orders/9999",
        }

    def test_get_order_by_id_returns_403_when_buyer_is_not_owner(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get,
            mock_stock_lock,
            mock_payments_create_session,
            mock_cart_clear,
            buyer_id="buyer_001",
        )

        response = self._client.get(
            f"/orders/{order_id}", headers=self._auth_headers(profile_id="buyer_002")
        )

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Order {order_id} does not belong to buyer buyer_002",
            "instance": f"/orders/{order_id}",
        }

    def test_get_order_by_id_returns_display_status_delivered_when_all_fulfillments_delivered(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship", headers=self._seller_headers(), json={}
        )
        self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery", headers=self._auth_headers()
        )

        response = self._client.get(f"/orders/{order_id}", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json()["status"] == "DELIVERED"

    # ====================== TESTS - GET /orders/{id}/history ====================== #

    def test_get_order_history_returns_merged_timeline(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())

        response = self._client.get(f"/orders/{order_id}/history", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}/history"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "events": [
                {
                    "level": "fulfillment",
                    "fromStatus": "CONFIRMED",
                    "toStatus": "PREPARING",
                    "actorType": response.json()["events"][0]["actorType"],
                    "actorId": response.json()["events"][0]["actorId"],
                    "createdAt": response.json()["events"][0]["createdAt"],
                },
                {
                    "level": "order",
                    "fromStatus": "PENDING",
                    "toStatus": "CONFIRMED",
                    "actorType": response.json()["events"][1]["actorType"],
                    "actorId": response.json()["events"][1]["actorId"],
                    "createdAt": response.json()["events"][1]["createdAt"],
                },
            ]
        }

    # ====================== TESTS - CA gaps (CP-1.5) ====================== #

    def test_get_order_by_id_shows_tracking_code_in_fulfillment(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship",
            headers=self._seller_headers(),
            json={"trackingCode": "TRK-999"},
        )

        response = self._client.get(f"/orders/{order_id}", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json()["fulfillments"][0]["trackingCode"] == "TRK-999"

    def test_get_order_by_id_shows_items_with_quantities_and_prices(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        cart_item = CartItem(
            product_id="42",
            seller_id="seller_001",
            title="Remera manga corta",
            quantity=3,
            unit_price=50.0,
        )
        order_id = self._confirmed_order_id(
            mock_cart_get,
            mock_stock_lock,
            mock_payments_create_session,
            mock_cart_clear,
            cart_item=cart_item,
        )

        response = self._client.get(f"/orders/{order_id}", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json()["items"] == [
            {
                "id": response.json()["items"][0]["id"],
                "sellerId": "seller_001",
                "productId": "42",
                "title": "Remera manga corta",
                "quantity": 3,
                "unitPrice": response.json()["items"][0]["unitPrice"],
            }
        ]
        assert response.json()["items"][0]["unitPrice"] is not None

    def test_get_order_history_returns_403_when_buyer_is_not_owner(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._confirmed_order_id(
            mock_cart_get,
            mock_stock_lock,
            mock_payments_create_session,
            mock_cart_clear,
            buyer_id="buyer_001",
        )

        response = self._client.get(
            f"/orders/{order_id}/history",
            headers=self._auth_headers(profile_id="buyer_002"),
        )

        assert response.url == f"{APPLICATION_URL}/orders/{order_id}/history"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Order {order_id} does not belong to buyer buyer_002",
            "instance": f"/orders/{order_id}/history",
        }

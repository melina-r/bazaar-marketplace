from collections.abc import Callable

import pytest
from fastapi import status
from fastapi.testclient import TestClient

from app.clients.models.cart_item import CartItem
from tests.conftest import APPLICATION_URL


class TestFulfillmentRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, api_client: TestClient) -> None:
        self._client = api_client

    # ====================== HELPERS ====================== #

    def _auth_headers(
        self, profile_id: str = "buyer_001", role: str = "customer"
    ) -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": role,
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
        seller_id: str = "seller_001",
    ) -> int:
        mock_cart_get([self._a_cart_item(seller_id=seller_id)])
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

    def _fulfillment_id_for(self, order_id: int, seller_id: str = "seller_001") -> int:
        resp = self._client.get(f"/orders/{order_id}", headers=self._auth_headers())
        return int(next(f["id"] for f in resp.json()["fulfillments"] if f["sellerId"] == seller_id))

    # ====================== TESTS - GET /fulfillments/{id} ====================== #

    def test_get_fulfillment_returns_200_for_seller(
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

        response = self._client.get(
            f"/fulfillments/{fulfillment_id}", headers=self._seller_headers()
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": fulfillment_id,
            "orderId": order_id,
            "sellerId": "seller_001",
            "status": "CONFIRMED",
            "trackingCode": None,
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "items": response.json()["items"],
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
        }
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_get_fulfillment_returns_403_for_non_owner_seller(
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

        response = self._client.get(
            f"/fulfillments/{fulfillment_id}", headers=self._seller_headers("other_seller")
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Fulfillment {fulfillment_id} does not belong to seller other_seller",
            "instance": f"/fulfillments/{fulfillment_id}",
        }

    def test_get_fulfillment_returns_404_when_does_not_exist(self) -> None:
        response = self._client.get("/fulfillments/9999", headers=self._seller_headers())

        assert response.url == f"{APPLICATION_URL}/fulfillments/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Fulfillment 9999 not found",
            "instance": "/fulfillments/9999",
        }

    # ====================== TESTS - PUT /fulfillments/{id}/prepare ====================== #

    def test_put_prepare_fulfillment_returns_200_and_advances_status(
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

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/prepare",
            headers=self._seller_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/prepare"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": fulfillment_id,
            "orderId": order_id,
            "sellerId": "seller_001",
            "status": "PREPARING",
            "trackingCode": None,
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "items": response.json()["items"],
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
        }
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_put_prepare_fulfillment_returns_403_when_not_owner_seller(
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

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/prepare",
            headers=self._seller_headers("other_seller"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/prepare"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Fulfillment {fulfillment_id} does not belong to seller other_seller",
            "instance": f"/fulfillments/{fulfillment_id}/prepare",
        }

    def test_put_prepare_fulfillment_returns_409_when_not_in_confirmed(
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

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/prepare",
            headers=self._seller_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/prepare"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": "Cannot advance to PREPARING from PREPARING",
            "instance": f"/fulfillments/{fulfillment_id}/prepare",
        }

    # ====================== TESTS - PUT /fulfillments/{id}/ship ====================== #

    def test_put_ship_fulfillment_returns_200_and_persists_tracking_code(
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

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/ship",
            headers=self._seller_headers(),
            json={"trackingCode": "TRK-123"},
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/ship"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": fulfillment_id,
            "orderId": order_id,
            "sellerId": "seller_001",
            "status": "SHIPPED",
            "trackingCode": "TRK-123",
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "items": response.json()["items"],
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
        }
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_put_ship_fulfillment_returns_200_when_no_tracking_code_in_body(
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

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/ship",
            headers=self._seller_headers(),
            json={},
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/ship"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": fulfillment_id,
            "orderId": order_id,
            "sellerId": "seller_001",
            "status": "SHIPPED",
            "trackingCode": None,
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "items": response.json()["items"],
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
        }
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_put_ship_fulfillment_returns_409_when_not_in_preparing(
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

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/ship",
            headers=self._seller_headers(),
            json={},
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/ship"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": "Cannot advance to SHIPPED from CONFIRMED",
            "instance": f"/fulfillments/{fulfillment_id}/ship",
        }

    # ====================== TESTS - PUT /fulfillments/{id}/confirm-delivery ====================== #  # noqa: E501

    def test_put_confirm_delivery_returns_200_and_advances_status(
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
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship", headers=self._seller_headers(), json={}
        )

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery",
            headers=self._auth_headers("buyer_001"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/confirm-delivery"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": fulfillment_id,
            "orderId": order_id,
            "sellerId": "seller_001",
            "status": "DELIVERED",
            "trackingCode": None,
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "items": response.json()["items"],
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
        }
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_put_confirm_delivery_returns_403_when_buyer_is_not_owner_of_order(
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
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())
        self._client.put(
            f"/fulfillments/{fulfillment_id}/ship", headers=self._seller_headers(), json={}
        )

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery",
            headers=self._auth_headers("other_buyer"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/confirm-delivery"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"User other_buyer is not the buyer of order {order_id}",
            "instance": f"/fulfillments/{fulfillment_id}/confirm-delivery",
        }

    def test_put_confirm_delivery_returns_409_when_not_in_shipped(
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
        fulfillment_id = self._fulfillment_id_for(order_id)

        response = self._client.put(
            f"/fulfillments/{fulfillment_id}/confirm-delivery",
            headers=self._auth_headers("buyer_001"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment_id}/confirm-delivery"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": "Cannot confirm delivery from CONFIRMED",
            "instance": f"/fulfillments/{fulfillment_id}/confirm-delivery",
        }

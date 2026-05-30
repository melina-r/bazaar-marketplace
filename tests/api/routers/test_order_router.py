from decimal import Decimal

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.repositories.fulfillment_repository import FulfillmentRepository
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_status import OrderStatus
from tests.conftest import APPLICATION_URL


class TestOrderRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session, api_client: TestClient) -> None:
        self._client = api_client
        self._repo = OrderRepository(db=db_session)
        self._fulfillment_repo = FulfillmentRepository(db=db_session)

    # ====================== HELPERS ====================== #

    def _order(
        self,
        buyer_id: str = "buyer_001",
        order_status: OrderStatus = OrderStatus.CONFIRMED,
    ) -> Order:
        return self._repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=Decimal("150.00"),
                status=order_status,
                shipping_address="Av. Corrientes 1234, CABA",
            )
        )

    def _fulfillment_in(
        self,
        order: Order,
        fulfillment_status: FulfillmentStatus,
        seller_id: str = "seller_001",
    ) -> Fulfillment:
        return self._fulfillment_repo.save(
            Fulfillment(
                id=None,
                order_id=order.id(),
                seller_id=seller_id,
                status=fulfillment_status,
            )
        )

    def _auth_headers(self, profile_id: str = "buyer_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "customer",
        }

    # ====================== TESTS - GET /orders/me ====================== #

    def test_get_orders_me_returns_200_with_paginated_list(self) -> None:
        order = self._order()

        response = self._client.get("/orders/me", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": order.id(),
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

    def test_get_orders_me_returns_correct_pagination_metadata(self) -> None:
        self._order(order_status=OrderStatus.CONFIRMED)
        self._order(order_status=OrderStatus.REJECTED)

        response = self._client.get("/orders/me?page=1&pageSize=1", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me?page=1&pageSize=1"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        body = response.json()
        assert body["pagination"]["total"] == 2
        assert body["pagination"]["page"] == 1
        assert body["pagination"]["pageSize"] == 1
        assert body["pagination"]["totalPages"] == 2
        assert body["pagination"]["hasMore"] is True
        assert len(body["data"]) == 1

    def test_get_orders_me_supports_status_filter_query_param(self) -> None:
        self._order(order_status=OrderStatus.CONFIRMED)
        self._order(order_status=OrderStatus.REJECTED)

        response = self._client.get("/orders/me?status=CONFIRMED", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me?status=CONFIRMED"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        body = response.json()
        assert body["pagination"]["total"] == 1
        assert body["data"][0]["status"] == "CONFIRMED"

    def test_get_orders_me_returns_400_when_status_query_param_is_invalid(self) -> None:
        response = self._client.get("/orders/me?status=INVALID", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/me?status=INVALID"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        body = response.json()
        assert body["type"] == "about:blank"
        assert body["title"] == "Bad Request"
        assert body["status"] == status.HTTP_400_BAD_REQUEST
        assert body["instance"] == "/orders/me"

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

    def test_get_order_by_id_returns_200_with_full_detail(self) -> None:
        order = self._order()

        response = self._client.get(f"/orders/{order.id()}", headers=self._auth_headers())

        assert response.url == f"{APPLICATION_URL}/orders/{order.id()}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": order.id(),
            "buyerId": "buyer_001",
            "totalAmount": response.json()["totalAmount"],
            "status": "CONFIRMED",
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
            "items": [],
            "fulfillments": [],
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

    def test_get_order_by_id_returns_403_when_buyer_is_not_owner(self) -> None:
        order = self._order(buyer_id="buyer_001")

        response = self._client.get(
            f"/orders/{order.id()}", headers=self._auth_headers(profile_id="buyer_002")
        )

        assert response.url == f"{APPLICATION_URL}/orders/{order.id()}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Order {order.id()} does not belong to buyer buyer_002",
            "instance": f"/orders/{order.id()}",
        }

    def test_get_order_by_id_returns_display_status_delivered_when_all_fulfillments_delivered(
        self,
    ) -> None:
        order = self._order(order_status=OrderStatus.CONFIRMED)
        self._fulfillment_in(order, FulfillmentStatus.DELIVERED)

        response = self._client.get(f"/orders/{order.id()}", headers=self._auth_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["status"] == "DELIVERED"

    # ====================== TESTS - GET /orders/{id}/history ====================== #

    def test_get_order_history_returns_merged_timeline(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)
        self._client.put(
            f"/fulfillments/{fulfillment.id()}/prepare",
            headers={
                "X-User-ID": "uid_seller_001",
                "X-User-Profile-ID": "seller_001",
                "X-User-Role": "customer",
            },
        )

        response = self._client.get(
            f"/orders/{order.id()}/history", headers=self._auth_headers()
        )

        assert response.url == f"{APPLICATION_URL}/orders/{order.id()}/history"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        body = response.json()
        assert len(body["events"]) == 1
        assert body["events"][0]["level"] == "fulfillment"
        assert body["events"][0]["toStatus"] == "PREPARING"

    def test_get_order_history_returns_403_when_buyer_is_not_owner(self) -> None:
        order = self._order(buyer_id="buyer_001")

        response = self._client.get(
            f"/orders/{order.id()}/history",
            headers=self._auth_headers(profile_id="buyer_002"),
        )

        assert response.url == f"{APPLICATION_URL}/orders/{order.id()}/history"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Order {order.id()} does not belong to buyer buyer_002",
            "instance": f"/orders/{order.id()}/history",
        }

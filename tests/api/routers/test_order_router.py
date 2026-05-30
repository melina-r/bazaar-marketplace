from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.order_status import OrderStatus


class TestOrderRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session, api_client: TestClient) -> None:
        self._client = api_client
        self._repo = OrderRepository(db=db_session)

    # ====================== HELPERS ====================== #

    def _order(
        self,
        buyer_id: str = "buyer_001",
        status: OrderStatus = OrderStatus.CONFIRMED,
    ) -> Order:
        return self._repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=Decimal("150.00"),
                status=status,
                shipping_address="Av. Corrientes 1234, CABA",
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
        self._order()

        response = self._client.get("/orders/me", headers=self._auth_headers())

        assert response.status_code == 200
        body = response.json()
        assert body["pagination"]["total"] == 1
        assert len(body["data"]) == 1
        assert body["data"][0]["buyerId"] == "buyer_001"

    def test_get_orders_me_returns_correct_pagination_metadata(self) -> None:
        self._order(status=OrderStatus.CONFIRMED)
        self._order(status=OrderStatus.REJECTED)

        response = self._client.get("/orders/me?page=1&pageSize=1", headers=self._auth_headers())

        body = response.json()
        assert body["pagination"]["total"] == 2
        assert body["pagination"]["page"] == 1
        assert body["pagination"]["pageSize"] == 1
        assert body["pagination"]["totalPages"] == 2
        assert body["pagination"]["hasMore"] is True
        assert len(body["data"]) == 1

    def test_get_orders_me_supports_status_filter_query_param(self) -> None:
        self._order(status=OrderStatus.CONFIRMED)
        self._order(status=OrderStatus.REJECTED)

        response = self._client.get("/orders/me?status=CONFIRMED", headers=self._auth_headers())

        body = response.json()
        assert body["pagination"]["total"] == 1
        assert body["data"][0]["status"] == "CONFIRMED"

    def test_get_orders_me_returns_400_when_status_query_param_is_invalid(self) -> None:
        response = self._client.get("/orders/me?status=INVALID", headers=self._auth_headers())

        assert response.status_code == 400

    def test_get_orders_me_returns_400_when_user_profile_id_header_missing(self) -> None:
        response = self._client.get(
            "/orders/me",
            headers={"X-User-ID": "uid_buyer", "X-User-Role": "customer"},
        )

        assert response.status_code == 400

    # ====================== TESTS - GET /orders/{id} ====================== #

    def test_get_order_by_id_returns_200_with_full_detail(self) -> None:
        order = self._order()

        response = self._client.get(f"/orders/{order.id()}", headers=self._auth_headers())

        assert response.status_code == 200
        body = response.json()
        assert body["id"] == order.id()
        assert body["buyerId"] == "buyer_001"
        assert body["status"] == "CONFIRMED"
        assert body["shippingAddress"] == "Av. Corrientes 1234, CABA"
        assert body["items"] == []
        assert body["fulfillments"] == []

    def test_get_order_by_id_returns_404_when_does_not_exist(self) -> None:
        response = self._client.get("/orders/9999", headers=self._auth_headers())

        assert response.status_code == 404

    def test_get_order_by_id_returns_403_when_buyer_is_not_owner(self) -> None:
        order = self._order(buyer_id="buyer_001")

        response = self._client.get(
            f"/orders/{order.id()}", headers=self._auth_headers(profile_id="buyer_002")
        )

        assert response.status_code == 403

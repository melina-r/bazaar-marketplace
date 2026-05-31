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


class TestFulfillmentRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session, api_client: TestClient) -> None:
        self._client = api_client
        self._order_repo = OrderRepository(db=db_session)
        self._fulfillment_repo = FulfillmentRepository(db=db_session)

    # ====================== HELPERS ====================== #

    def _order(self, buyer_id: str = "buyer_001") -> Order:
        # TODO Plan 2: reemplazar con POST /orders/checkout cuando exista
        return self._order_repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=Decimal("150.00"),
                status=OrderStatus.CONFIRMED,
                shipping_address="Av. Corrientes 1234, CABA",
            )
        )

    def _fulfillment_in(
        self,
        order: Order,
        fulfillment_status: FulfillmentStatus,
        seller_id: str = "seller_001",
    ) -> Fulfillment:
        # TODO Plan 2: reemplazar con callback de Pagos → confirma orden → crea fulfillment
        return self._fulfillment_repo.save(
            Fulfillment(
                id=None,
                order_id=order.id(),
                seller_id=seller_id,
                status=fulfillment_status,
            )
        )

    def _auth_headers(self, profile_id: str, role: str = "customer") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": role,
        }

    # ====================== TESTS - GET /fulfillments/{id} ====================== #

    def test_get_fulfillment_returns_200_for_seller(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        response = self._client.get(
            f"/fulfillments/{fulfillment.id()}", headers=self._auth_headers("seller_001")
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": fulfillment.id(),
            "orderId": order.id(),
            "sellerId": "seller_001",
            "status": "CONFIRMED",
            "trackingCode": None,
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "items": [],
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
        }
        assert response.json()["createdAt"] is not None
        assert response.json()["updatedAt"] is not None

    def test_get_fulfillment_returns_403_for_non_owner_seller(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        response = self._client.get(
            f"/fulfillments/{fulfillment.id()}", headers=self._auth_headers("other_seller")
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Fulfillment {fulfillment.id()} does not belong to seller other_seller",
            "instance": f"/fulfillments/{fulfillment.id()}",
        }

    def test_get_fulfillment_returns_404_when_does_not_exist(self) -> None:
        response = self._client.get("/fulfillments/9999", headers=self._auth_headers("seller_001"))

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

    def test_put_prepare_fulfillment_returns_200_and_advances_status(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/prepare",
            headers=self._auth_headers("seller_001"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/prepare"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json()["status"] == "PREPARING"

    def test_put_prepare_fulfillment_returns_403_when_not_owner_seller(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/prepare",
            headers=self._auth_headers("other_seller"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/prepare"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

    def test_put_prepare_fulfillment_returns_409_when_not_in_confirmed(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/prepare",
            headers=self._auth_headers("seller_001"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/prepare"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": "Cannot advance to PREPARING from PREPARING",
            "instance": f"/fulfillments/{fulfillment.id()}/prepare",
        }

    # ====================== TESTS - PUT /fulfillments/{id}/ship ====================== #

    def test_put_ship_fulfillment_returns_200_and_persists_tracking_code(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/ship",
            headers=self._auth_headers("seller_001"),
            json={"trackingCode": "TRK-123"},
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/ship"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json()["status"] == "SHIPPED"
        assert response.json()["trackingCode"] == "TRK-123"

    def test_put_ship_fulfillment_returns_200_when_no_tracking_code_in_body(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/ship",
            headers=self._auth_headers("seller_001"),
            json={},
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/ship"
        assert response.status_code == status.HTTP_200_OK
        assert response.json()["status"] == "SHIPPED"
        assert response.json()["trackingCode"] is None

    def test_put_ship_fulfillment_returns_409_when_not_in_preparing(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/ship",
            headers=self._auth_headers("seller_001"),
            json={},
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/ship"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"

    # ====================== TESTS - PUT /fulfillments/{id}/confirm-delivery ====================== #  # noqa: E501

    def test_put_confirm_delivery_returns_200_and_advances_status(self) -> None:
        order = self._order(buyer_id="buyer_001")
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/confirm-delivery",
            headers=self._auth_headers("buyer_001"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/confirm-delivery"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json()["status"] == "DELIVERED"

    def test_put_confirm_delivery_returns_403_when_buyer_is_not_owner_of_order(self) -> None:
        order = self._order(buyer_id="buyer_001")
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/confirm-delivery",
            headers=self._auth_headers("other_buyer"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/confirm-delivery"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

    def test_put_confirm_delivery_returns_409_when_not_in_shipped(self) -> None:
        order = self._order(buyer_id="buyer_001")
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        response = self._client.put(
            f"/fulfillments/{fulfillment.id()}/confirm-delivery",
            headers=self._auth_headers("buyer_001"),
        )

        assert response.url == f"{APPLICATION_URL}/fulfillments/{fulfillment.id()}/confirm-delivery"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"

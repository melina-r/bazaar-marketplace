from collections.abc import Generator
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.fulfillment_repository import FulfillmentRepository
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.models.order_status_history_record import OrderStatusHistoryRecord
from app.repositories.order_repository import OrderRepository
from app.services.fulfillment_service import FulfillmentService
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole


class TestFulfillmentService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._db_session = db_session
        self._service = FulfillmentService(db_session=db_session)
        self._order_repo = OrderRepository(db=db_session)
        self._fulfillment_repo = FulfillmentRepository(db=db_session)
        yield

    # ====================== HELPERS ====================== #

    def _order(self, buyer_id: str = "buyer_001") -> Order:
        # TODO Plan 2: reemplazar con FulfillmentService.create_order(...) cuando exista
        return self._order_repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=Decimal("100.00"),
                status=OrderStatus.CONFIRMED,
                shipping_address="Av. Corrientes 1234, CABA",
            )
        )

    def _fulfillment_in(
        self,
        order: Order,
        status: FulfillmentStatus,
        seller_id: str = "seller_001",
    ) -> Fulfillment:
        # TODO Plan 2: reemplazar con service.create_fulfillment(...) cuando exista
        return self._fulfillment_repo.save(
            Fulfillment(
                id=None,
                order_id=order.id(),
                seller_id=seller_id,
                status=status,
            )
        )

    def _seller(self, profile_id: str = "seller_001") -> User:
        return User(
            user_id=f"uid_{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    def _buyer(self, profile_id: str = "buyer_001") -> User:
        return User(
            user_id=f"uid_{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    # ====================== TESTS - get_fulfillment ====================== #

    def test_get_fulfillment_returns_fulfillment_for_owner_seller(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        result = self._service.get_fulfillment(fulfillment.id(), seller_id="seller_001")

        assert result.id() == fulfillment.id()
        assert result.seller_id() == "seller_001"

    def test_get_fulfillment_raises_not_found_when_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Fulfillment 9999 not found"):
            self._service.get_fulfillment(9999, seller_id="seller_001")

    def test_get_fulfillment_raises_permissions_error_when_not_owner(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(PermissionsError):
            self._service.get_fulfillment(fulfillment.id(), seller_id="other_seller")

    # ====================== TESTS - prepare ====================== #

    def test_prepare_fulfillment_delegates_to_model_and_persists(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        result = self._service.prepare(fulfillment.id(), self._seller())

        assert result.status() == FulfillmentStatus.PREPARING

    def test_prepare_fulfillment_raises_permissions_error_when_not_owner_seller(
        self,
    ) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(PermissionsError):
            self._service.prepare(fulfillment.id(), self._seller("other_seller"))

    def test_prepare_fulfillment_propagates_conflict_error_when_not_in_confirmed(
        self,
    ) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        with pytest.raises(ConflictError, match="Cannot advance to PREPARING from PREPARING"):
            self._service.prepare(fulfillment.id(), self._seller())

    # ====================== TESTS - ship ====================== #

    def test_ship_fulfillment_delegates_to_model_with_tracking_code(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        result = self._service.ship(fulfillment.id(), self._seller(), tracking_code="TRK-123")

        assert result.status() == FulfillmentStatus.SHIPPED
        assert result.tracking_code() == "TRK-123"

    def test_ship_fulfillment_works_without_tracking_code(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        result = self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

        assert result.status() == FulfillmentStatus.SHIPPED
        assert result.tracking_code() is None

    def test_ship_fulfillment_propagates_conflict_error_when_not_in_preparing(
        self,
    ) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to SHIPPED from CONFIRMED"):
            self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

    # ====================== TESTS - confirm_delivery ====================== #

    def test_confirm_delivery_delegates_to_model_and_persists(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        result = self._service.confirm_delivery(fulfillment.id(), self._buyer())

        assert result.status() == FulfillmentStatus.DELIVERED

    def test_confirm_delivery_propagates_permissions_error_when_not_buyer_of_order(
        self,
    ) -> None:
        order = self._order(buyer_id="buyer_001")
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        with pytest.raises(PermissionsError):
            self._service.confirm_delivery(fulfillment.id(), self._buyer("other_buyer"))

    def test_confirm_delivery_propagates_conflict_error_when_not_in_shipped(self) -> None:
        order = self._order()
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot confirm delivery from CONFIRMED"):
            self._service.confirm_delivery(fulfillment.id(), self._buyer())

    # ====================== TESTS - get_order_history ====================== #

    def test_get_order_history_returns_empty_when_no_transitions(self) -> None:
        order = self._order()

        events = self._service.get_order_history(order.id(), self._buyer())

        assert events == []

    def test_get_order_history_merges_order_and_fulfillment_histories(self) -> None:
        order = self._order()
        self._order_repo.save_status_history_record(
            OrderStatusHistoryRecord(
                id=None,
                order_id=order.id(),
                from_status=None,
                to_status=OrderStatus.CONFIRMED,
                actor_type=OrderActorType.PAYMENT_SERVICE,
                actor_id=None,
            )
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)
        self._service.prepare(fulfillment.id(), self._seller())

        events = self._service.get_order_history(order.id(), self._buyer())

        assert len(events) == 2
        levels = {e.level for e in events}
        assert "order" in levels
        assert "fulfillment" in levels
        order_event = next(e for e in events if e.level == "order")
        fulfillment_event = next(e for e in events if e.level == "fulfillment")
        assert order_event.to_status == "CONFIRMED"
        assert fulfillment_event.to_status == "PREPARING"

    def test_get_order_history_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Order 9999 not found"):
            self._service.get_order_history(9999, self._buyer())

    def test_get_order_history_raises_permissions_error_when_buyer_is_not_owner(
        self,
    ) -> None:
        order = self._order(buyer_id="buyer_001")

        with pytest.raises(PermissionsError):
            self._service.get_order_history(order.id(), self._buyer("other_buyer"))

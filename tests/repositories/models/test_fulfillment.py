from decimal import Decimal

import pytest

from app.exceptions.conflict_error import ConflictError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.services.models.fulfillment_actor_type import FulfillmentActorType
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole


class TestFulfillment:
    # ====================== HELPERS ====================== #

    def _order(self, buyer_id: str = "buyer_001") -> Order:
        return Order(
            id=1,
            buyer_id=buyer_id,
            total_amount=Decimal("100.00"),
            status=OrderStatus.CONFIRMED,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    def _fulfillment_in(self, status: FulfillmentStatus) -> Fulfillment:
        f = Fulfillment(id=1, order_id=1, seller_id="seller_001", status=status)
        f._order = self._order()
        return f

    def _seller(self) -> User:
        return User(user_id="uid_seller", user_profile_id="seller_001", user_role=UserRole.CUSTOMER)

    def _buyer(self) -> User:
        return User(user_id="uid_buyer", user_profile_id="buyer_001", user_role=UserRole.CUSTOMER)

    def _another_user(self) -> User:
        return User(user_id="uid_other", user_profile_id="other_001", user_role=UserRole.CUSTOMER)

    # ====================== TESTS - ADVANCE TO PREPARING ====================== #

    def test_advance_to_preparing_from_confirmed(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.CONFIRMED)

        fulfillment.advance_to_preparing(self._seller())

        assert fulfillment.status() == FulfillmentStatus.PREPARING
        event = fulfillment.status_history()[0]
        assert event.from_status() == FulfillmentStatus.CONFIRMED
        assert event.to_status() == FulfillmentStatus.PREPARING
        assert event.actor_type() == FulfillmentActorType.SELLER
        assert event.actor_id() == self._seller().profile_id()

    def test_advance_to_preparing_from_non_confirmed_raises(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.PREPARING)

        with pytest.raises(ConflictError, match="Cannot advance to PREPARING from PREPARING"):
            fulfillment.advance_to_preparing(self._seller())

    # ====================== TESTS - ADVANCE TO SHIPPED ====================== #

    def test_advance_to_shipped_with_tracking_code(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.PREPARING)

        fulfillment.advance_to_shipped(self._seller(), tracking_code="TRK-123")

        assert fulfillment.status() == FulfillmentStatus.SHIPPED
        assert fulfillment.tracking_code() == "TRK-123"

    def test_advance_to_shipped_without_tracking_code(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.PREPARING)

        fulfillment.advance_to_shipped(self._seller(), tracking_code=None)

        assert fulfillment.status() == FulfillmentStatus.SHIPPED
        assert fulfillment.tracking_code() is None

    def test_advance_to_shipped_from_non_preparing_raises(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to SHIPPED from CONFIRMED"):
            fulfillment.advance_to_shipped(self._seller(), tracking_code=None)

    # ====================== TESTS - CONFIRM DELIVERY ====================== #

    def test_confirm_delivery_from_shipped(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.SHIPPED)

        fulfillment.confirm_delivery(self._buyer())

        assert fulfillment.status() == FulfillmentStatus.DELIVERED
        event = fulfillment.status_history()[0]
        assert event.from_status() == FulfillmentStatus.SHIPPED
        assert event.to_status() == FulfillmentStatus.DELIVERED
        assert event.actor_type() == FulfillmentActorType.BUYER
        assert event.actor_id() == self._buyer().profile_id()

    def test_confirm_delivery_from_non_shipped_raises(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.PREPARING)

        with pytest.raises(ConflictError, match="Cannot confirm delivery from PREPARING"):
            fulfillment.confirm_delivery(self._buyer())

    def test_confirm_delivery_by_non_buyer_raises(self) -> None:
        fulfillment = self._fulfillment_in(FulfillmentStatus.SHIPPED)

        with pytest.raises(PermissionsError, match="is not the buyer of order"):
            fulfillment.confirm_delivery(self._another_user())

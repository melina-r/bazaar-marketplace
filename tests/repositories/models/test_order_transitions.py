from decimal import Decimal

import pytest

from app.exceptions.conflict_error import ConflictError
from app.repositories.models.order import Order
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus


class TestOrderTransitions:
    # ====================== HELPERS ====================== #

    def _order(self, status: OrderStatus = OrderStatus.PENDING) -> Order:
        return Order(
            id=1,
            buyer_id="buyer_001",
            total_amount=Decimal("150.00"),
            status=status,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    # ====================== TESTS - ADVANCE TO CONFIRMED ====================== #

    def test_advance_to_confirmed_from_pending(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_confirmed()

        assert order.status() == OrderStatus.CONFIRMED

    def test_advance_to_confirmed_uses_payment_service_actor(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_confirmed()

        record = order.status_history()[0]
        assert record.from_status() == OrderStatus.PENDING
        assert record.to_status() == OrderStatus.CONFIRMED
        assert record.actor_type() == OrderActorType.PAYMENT_SERVICE

    def test_advance_to_confirmed_raises_conflict_when_not_pending(self) -> None:
        order = self._order(OrderStatus.REJECTED)

        with pytest.raises(ConflictError, match="Cannot advance to CONFIRMED from REJECTED"):
            order.advance_to_confirmed()

    # ====================== TESTS - ADVANCE TO REJECTED ====================== #

    def test_advance_to_rejected_from_pending(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_rejected(OrderActorType.PAYMENT_SERVICE)

        assert order.status() == OrderStatus.REJECTED

    def test_advance_to_rejected_uses_given_actor_type(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_rejected(OrderActorType.PRODUCTS_SERVICE)

        record = order.status_history()[0]
        assert record.from_status() == OrderStatus.PENDING
        assert record.to_status() == OrderStatus.REJECTED
        assert record.actor_type() == OrderActorType.PRODUCTS_SERVICE

    def test_advance_to_rejected_raises_conflict_when_not_pending(self) -> None:
        order = self._order(OrderStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to REJECTED from CONFIRMED"):
            order.advance_to_rejected(OrderActorType.PAYMENT_SERVICE)

    # ====================== TESTS - ADVANCE TO CANCELLED ====================== #

    def test_advance_to_cancelled_from_pending_changes_status(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_cancelled()

        assert order.status() == OrderStatus.CANCELLED

    def test_advance_to_cancelled_from_pending_appends_history_with_ttl_job_actor(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_cancelled()

        record = order.status_history()[0]
        assert record.from_status() == OrderStatus.PENDING
        assert record.to_status() == OrderStatus.CANCELLED
        assert record.actor_type() == OrderActorType.SYSTEM_TTL_JOB
        assert record.actor_id() is None

    def test_advance_to_cancelled_from_confirmed_raises_conflict(self) -> None:
        order = self._order(OrderStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to CANCELLED from CONFIRMED"):
            order.advance_to_cancelled()

    def test_advance_to_cancelled_from_rejected_raises_conflict(self) -> None:
        order = self._order(OrderStatus.REJECTED)

        with pytest.raises(ConflictError, match="Cannot advance to CANCELLED from REJECTED"):
            order.advance_to_cancelled()

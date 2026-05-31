from decimal import Decimal

import pytest

from app.exceptions.conflict_error import ConflictError
from app.repositories.models.order import Order
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus


class TestOrderTransitions:
    # ====================== HELPERS ====================== #

    def _order(self, status: OrderStatus = OrderStatus.INITIATED) -> Order:
        return Order(
            id=1,
            buyer_id="buyer_001",
            total_amount=Decimal("150.00"),
            status=status,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    # ====================== TESTS - INIT ====================== #

    def test_order_init_accepts_initiated_status(self) -> None:
        order = self._order(OrderStatus.INITIATED)

        assert order.status() == OrderStatus.INITIATED

    # ====================== TESTS - ADVANCE TO STOCK_LOCK_PENDING ====================== #

    def test_advance_to_stock_lock_pending_from_initiated(self) -> None:
        order = self._order(OrderStatus.INITIATED)

        order.advance_to_stock_lock_pending()

        assert order.status() == OrderStatus.STOCK_LOCK_PENDING

    def test_advance_to_stock_lock_pending_raises_conflict_when_not_initiated(self) -> None:
        order = self._order(OrderStatus.PENDING)

        with pytest.raises(
            ConflictError, match="Cannot advance to STOCK_LOCK_PENDING from PENDING"
        ):
            order.advance_to_stock_lock_pending()

    def test_advance_to_stock_lock_pending_appends_history_record_with_order_service_actor(
        self,
    ) -> None:
        order = self._order(OrderStatus.INITIATED)

        order.advance_to_stock_lock_pending()

        assert len(order.status_history()) == 1
        record = order.status_history()[0]
        assert record.from_status() == OrderStatus.INITIATED
        assert record.to_status() == OrderStatus.STOCK_LOCK_PENDING
        assert record.actor_type() == OrderActorType.ORDER_SERVICE
        assert record.actor_id() is None

    # ====================== TESTS - ADVANCE TO STOCK_LOCKED ====================== #

    def test_advance_to_stock_locked_from_stock_lock_pending(self) -> None:
        order = self._order(OrderStatus.STOCK_LOCK_PENDING)

        order.advance_to_stock_locked()

        assert order.status() == OrderStatus.STOCK_LOCKED

    def test_advance_to_stock_locked_raises_conflict_when_not_stock_lock_pending(self) -> None:
        order = self._order(OrderStatus.INITIATED)

        with pytest.raises(ConflictError, match="Cannot advance to STOCK_LOCKED from INITIATED"):
            order.advance_to_stock_locked()

    # ====================== TESTS - ADVANCE TO PAYMENT_LINK_PENDING ====================== #

    def test_advance_to_payment_link_pending_from_stock_locked(self) -> None:
        order = self._order(OrderStatus.STOCK_LOCKED)

        order.advance_to_payment_link_pending()

        assert order.status() == OrderStatus.PAYMENT_LINK_PENDING

    # ====================== TESTS - ADVANCE TO PENDING ====================== #

    def test_advance_to_pending_from_payment_link_pending(self) -> None:
        order = self._order(OrderStatus.PAYMENT_LINK_PENDING)

        order.advance_to_pending()

        assert order.status() == OrderStatus.PENDING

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
        order = self._order(OrderStatus.STOCK_LOCKED)

        with pytest.raises(ConflictError, match="Cannot advance to CONFIRMED from STOCK_LOCKED"):
            order.advance_to_confirmed()

    # ====================== TESTS - ADVANCE TO REJECTED ====================== #

    def test_advance_to_rejected_from_pending(self) -> None:
        order = self._order(OrderStatus.PENDING)

        order.advance_to_rejected()

        assert order.status() == OrderStatus.REJECTED

    def test_advance_to_rejected_raises_conflict_when_not_pending(self) -> None:
        order = self._order(OrderStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to REJECTED from CONFIRMED"):
            order.advance_to_rejected()

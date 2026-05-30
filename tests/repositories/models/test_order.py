from decimal import Decimal

from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_display_status import OrderDisplayStatus
from app.services.models.order_status import OrderStatus


class TestOrder:
    # ====================== HELPERS ====================== #

    def _order(self, status: OrderStatus = OrderStatus.CONFIRMED) -> Order:
        return Order(
            id=1,
            buyer_id="buyer_001",
            total_amount=Decimal("100.00"),
            status=status,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    def _fulfillment_in(self, status: FulfillmentStatus) -> Fulfillment:
        return Fulfillment(id=1, order_id=1, seller_id="seller_001", status=status)

    # ====================== TESTS - display_status ====================== #

    def test_display_status_returns_persisted_when_no_fulfillments(self) -> None:
        order = self._order(OrderStatus.CONFIRMED)

        assert order.display_status() == OrderDisplayStatus.CONFIRMED

    def test_display_status_returns_delivered_when_all_fulfillments_delivered(self) -> None:
        order = self._order(OrderStatus.CONFIRMED)
        order._fulfillments = [
            self._fulfillment_in(FulfillmentStatus.DELIVERED),
            self._fulfillment_in(FulfillmentStatus.DELIVERED),
        ]

        assert order.display_status() == OrderDisplayStatus.DELIVERED

    def test_display_status_returns_persisted_when_some_fulfillments_not_delivered(self) -> None:
        order = self._order(OrderStatus.CONFIRMED)
        order._fulfillments = [
            self._fulfillment_in(FulfillmentStatus.DELIVERED),
            self._fulfillment_in(FulfillmentStatus.SHIPPED),
        ]

        assert order.display_status() == OrderDisplayStatus.CONFIRMED

    def test_display_status_returns_persisted_for_rejected_regardless_of_fulfillments(
        self,
    ) -> None:
        order = self._order(OrderStatus.REJECTED)
        order._fulfillments = [self._fulfillment_in(FulfillmentStatus.DELIVERED)]

        assert order.display_status() == OrderDisplayStatus.REJECTED

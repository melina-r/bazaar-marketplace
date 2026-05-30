from datetime import datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.order_status import OrderStatus


class TestOrderRepository:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> None:
        self._db = db_session
        self._repo = OrderRepository(db=db_session)

    # ====================== HELPERS ====================== #

    def _order(
        self,
        buyer_id: str = "buyer_001",
        status: OrderStatus = OrderStatus.CONFIRMED,
        created_at: datetime | None = None,
    ) -> Order:
        order = Order(
            id=None,
            buyer_id=buyer_id,
            total_amount=Decimal("100.00"),
            status=status,
            shipping_address="Av. Corrientes 1234, CABA",
            created_at=created_at,
        )
        return self._repo.save(order)

    # ====================== TESTS - list_by_buyer ====================== #

    def test_list_by_buyer_returns_orders_ordered_by_created_at_desc(self) -> None:
        older = self._order(
            status=OrderStatus.CONFIRMED, created_at=datetime.now() - timedelta(seconds=5)
        )
        newer = self._order(status=OrderStatus.REJECTED)

        orders, total = self._repo.list_by_buyer("buyer_001", status=None, limit=10, offset=0)

        assert total == 2
        assert orders[0].id() == newer.id()
        assert orders[1].id() == older.id()

    def test_list_by_buyer_filters_by_status(self) -> None:
        self._order(buyer_id="buyer_001", status=OrderStatus.CONFIRMED)
        self._order(buyer_id="buyer_001", status=OrderStatus.REJECTED)
        self._order(buyer_id="buyer_002", status=OrderStatus.CONFIRMED)

        orders, total = self._repo.list_by_buyer(
            "buyer_001", status=OrderStatus.CONFIRMED, limit=10, offset=0
        )

        assert total == 1
        assert orders[0].status() == OrderStatus.CONFIRMED
        assert orders[0].buyer_id() == "buyer_001"

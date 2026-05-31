from collections.abc import Generator
from datetime import datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.order_status import OrderStatus
from app.services.order_service import OrderService


class TestOrderService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._db_session = db_session
        self._service = OrderService(db_session=db_session)
        self._repo = OrderRepository(db=db_session)

        yield

    # ====================== HELPERS ====================== #

    def _order(
        self,
        buyer_id: str = "buyer_001",
        status: OrderStatus = OrderStatus.CONFIRMED,
        created_at: datetime | None = None,
    ) -> Order:
        # TODO Plan 2: reemplazar con OrderService.create_order(...) cuando exista
        return self._repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=Decimal("100.00"),
                status=status,
                shipping_address="Av. Corrientes 1234, CABA",
                created_at=created_at,
            )
        )

    # ====================== TESTS - list_my_orders ====================== #

    def test_list_my_orders_returns_orders_for_buyer(self) -> None:
        order = self._order()

        result, total = self._service.list_my_orders("buyer_001", status=None, page=1, page_size=20)

        assert total == 1
        assert result[0].id() == order.id()
        assert result[0].buyer_id() == "buyer_001"

    def test_list_my_orders_excludes_other_buyers_orders(self) -> None:
        self._order(buyer_id="buyer_001")
        self._order(buyer_id="buyer_002")

        result, total = self._service.list_my_orders("buyer_001", status=None, page=1, page_size=20)

        assert total == 1
        assert result[0].buyer_id() == "buyer_001"

    def test_list_my_orders_filters_by_status(self) -> None:
        self._order(status=OrderStatus.CONFIRMED)
        self._order(status=OrderStatus.REJECTED)

        result, total = self._service.list_my_orders(
            "buyer_001", status=OrderStatus.CONFIRMED, page=1, page_size=20
        )

        assert total == 1
        assert result[0].status() == OrderStatus.CONFIRMED

    def test_list_my_orders_returns_empty_when_no_orders(self) -> None:
        result, total = self._service.list_my_orders("buyer_001", status=None, page=1, page_size=20)

        assert result == []
        assert total == 0

    def test_list_my_orders_returns_orders_ordered_by_created_at_desc(self) -> None:
        older = self._order(created_at=datetime.now() - timedelta(seconds=5))
        newer = self._order()

        result, _ = self._service.list_my_orders("buyer_001", status=None, page=1, page_size=20)

        assert result[0].id() == newer.id()
        assert result[1].id() == older.id()

    # ====================== TESTS - get_my_order ====================== #

    def test_get_my_order_returns_order_for_buyer(self) -> None:
        order = self._order()

        result = self._service.get_my_order(order_id=order.id(), buyer_id="buyer_001")

        assert result.id() == order.id()
        assert result.buyer_id() == "buyer_001"
        assert result.shipping_address() == "Av. Corrientes 1234, CABA"

    def test_get_my_order_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Order 9999 not found"):
            self._service.get_my_order(order_id=9999, buyer_id="buyer_001")

    def test_get_my_order_raises_permissions_error_when_buyer_is_not_owner(self) -> None:
        order = self._order(buyer_id="buyer_001")

        with pytest.raises(PermissionsError):
            self._service.get_my_order(order_id=order.id(), buyer_id="other_buyer")

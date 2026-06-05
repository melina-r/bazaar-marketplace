from collections.abc import Callable, Generator
from datetime import datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.clients.products_client import ProductsClient
from app.repositories.models.order import Order
from app.services.models.order_status import OrderStatus
from app.services.order_expiry_service import OrderExpiryService
from app.services.order_service import OrderService


class TestOrderExpiryService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._order_service = OrderService(db_session=db_session)
        self._expiry_service = OrderExpiryService(
            order_service=self._order_service,
            products_client=ProductsClient(
                base_url=environment_configuration.products_service_url,
                timeout_seconds=5.0,
            ),
        )
        yield

    # ====================== HELPERS ====================== #

    def _buyer_id(self, n: int = 1) -> str:
        return f"buyer-{n:03d}"

    def _pending_order(self, buyer_id: str | None = None) -> Order:
        return self._order_service.create_pending_order(
            buyer_id=buyer_id or self._buyer_id(),
            total_amount=Decimal("100.00"),
            shipping_address="Av. Corrientes 1234, CABA",
        )

    def _future_threshold(self) -> datetime:
        return datetime.now() + timedelta(seconds=1)

    def _past_threshold(self) -> datetime:
        return datetime.now() - timedelta(minutes=15)

    # ====================== TESTS ====================== #

    def test_expire_pending_orders_returns_zero_when_none_match(self) -> None:
        self._pending_order()

        count = self._expiry_service.expire_pending_orders_before(self._past_threshold())

        assert count == 0

    def test_expire_pending_orders_cancels_each_expired_order(
        self, mock_stock_release: Callable[..., None]
    ) -> None:
        order_a = self._pending_order(self._buyer_id(1))
        order_b = self._pending_order(self._buyer_id(2))
        mock_stock_release(order_a.id())
        mock_stock_release(order_b.id())

        self._expiry_service.expire_pending_orders_before(self._future_threshold())

        assert self._order_service.get_order_by_id(order_a.id()).status() == OrderStatus.CANCELLED
        assert self._order_service.get_order_by_id(order_b.id()).status() == OrderStatus.CANCELLED

    def test_expire_pending_orders_returns_count_of_expired_orders(
        self, mock_stock_release: Callable[..., None]
    ) -> None:
        order_a = self._pending_order(self._buyer_id(1))
        order_b = self._pending_order(self._buyer_id(2))
        mock_stock_release(order_a.id())
        mock_stock_release(order_b.id())

        count = self._expiry_service.expire_pending_orders_before(self._future_threshold())

        assert count == 2

    def test_expire_pending_orders_calls_release_for_each_order(
        self, mock_stock_release: Callable[..., None]
    ) -> None:
        order_a = self._pending_order(self._buyer_id(1))
        order_b = self._pending_order(self._buyer_id(2))
        mock_stock_release(order_a.id())
        mock_stock_release(order_b.id())

        self._expiry_service.expire_pending_orders_before(self._future_threshold())
        # pytest_httpx falla si los mocks registrados con add_response no son consumidos

    def test_release_failure_does_not_prevent_other_cancellations(
        self, mock_stock_release: Callable[..., None]
    ) -> None:
        order_a = self._pending_order(self._buyer_id(1))
        order_b = self._pending_order(self._buyer_id(2))
        mock_stock_release(order_a.id(), status_code=503)
        mock_stock_release(order_b.id(), status_code=204)

        self._expiry_service.expire_pending_orders_before(self._future_threshold())

        assert self._order_service.get_order_by_id(order_a.id()).status() == OrderStatus.CANCELLED
        assert self._order_service.get_order_by_id(order_b.id()).status() == OrderStatus.CANCELLED

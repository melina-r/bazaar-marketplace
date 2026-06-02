from collections.abc import Generator
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.order_status import OrderStatus


class TestOrderRepository:
    # ====================== SET UP / TEAR DOWN ======================

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._repo = OrderRepository(db=db_session)
        yield

    # ====================== HELPERS ======================

    def _pending_order(self, buyer_id: str = "buyer-001") -> Order:
        return Order(
            id=None,
            buyer_id=buyer_id,
            total_amount=Decimal("100.00"),
            status=OrderStatus.PENDING,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    def _confirmed_order(self, buyer_id: str = "buyer-001") -> Order:
        return Order(
            id=None,
            buyer_id=buyer_id,
            total_amount=Decimal("100.00"),
            status=OrderStatus.CONFIRMED,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    # ====================== TESTS - partial unique index (CA 4 concurrencia) ======================

    def test_unique_index_prevents_two_pending_orders_for_same_buyer(self) -> None:
        self._repo.save(self._pending_order())

        with pytest.raises(IntegrityError):
            self._repo.save(self._pending_order())

    def test_unique_index_allows_two_non_pending_orders_for_same_buyer(self) -> None:
        # El índice es parcial: solo aplica a PENDING.
        # Un comprador puede tener múltiples órdenes en otros estados.
        self._repo.save(self._confirmed_order())
        self._repo.save(self._confirmed_order())  # no debe lanzar

    def test_unique_index_allows_two_buyers_each_with_one_pending_order(self) -> None:
        self._repo.save(self._pending_order(buyer_id="buyer-001"))
        self._repo.save(self._pending_order(buyer_id="buyer-002"))  # distinto buyer, no debe lanzar

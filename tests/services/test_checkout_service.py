from collections.abc import Callable, Generator
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.clients.cart_client import CartClient
from app.clients.models.cart_item import CartItem
from app.clients.payments_client import PaymentsClient
from app.clients.products_stock_client import ProductsStockClient
from app.exceptions.conflict_error import ConflictError
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.repositories.order_repository import OrderRepository
from app.services.checkout_service import CheckoutService
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole


class TestCheckoutService:
    # ====================== SET UP / TEAR DOWN ======================

    _PAYMENT_LINK = "https://checkout.stripe.com/pay/test_abc123"
    _SUCCESS_URL = "https://app.bazaar.com/success"
    _CANCEL_URL = "https://app.bazaar.com/cancel"

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._db_session = db_session
        self._order_repo = OrderRepository(db=db_session)
        self._service = CheckoutService(
            db_session=db_session,
            cart_client=CartClient(
                base_url=environment_configuration.cart_service_url,
                timeout_seconds=5.0,
            ),
            products_client=ProductsStockClient(
                base_url=environment_configuration.products_service_url,
                timeout_seconds=5.0,
            ),
            payments_client=PaymentsClient(
                base_url=environment_configuration.payments_service_url,
                timeout_seconds=5.0,
            ),
        )
        yield

    # ====================== HELPERS ======================

    def _buyer(self, profile_id: str = "buyer-profile-1") -> User:
        return User(
            user_id=f"firebase-uid-{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    def _cart_item(
        self,
        product_id: str = "7",
        seller_id: str = "seller-1",
        quantity: int = 2,
        unit_price: float = 150.0,
    ) -> CartItem:
        return CartItem(
            product_id=product_id,
            seller_id=seller_id,
            title="Running shoes",
            quantity=quantity,
            unit_price=unit_price,
        )

    def _checkout(self, buyer: User | None = None) -> tuple[int, str]:
        return self._service.checkout(
            buyer=buyer or self._buyer(),
            shipping_address="Av. Corrientes 1234, CABA",
            success_url=self._SUCCESS_URL,
            cancel_url=self._CANCEL_URL,
        )

    def _order_in(
        self,
        status: OrderStatus,
        buyer_id: str = "buyer-profile-1",
        total_amount: Decimal = Decimal("300.00"),
    ) -> Order:
        return self._order_repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=total_amount,
                status=status,
                shipping_address="Av. Corrientes 1234, CABA",
            )
        )

    def _order_item_for(self, order: Order) -> OrderItem:
        return self._order_repo.save_item(
            OrderItem(
                id=None,
                order_id=order.id(),
                seller_id="seller-1",
                product_id="7",
                title="Running shoes",
                quantity=2,
                unit_price=Decimal("150.00"),
            )
        )

    # ====================== TESTS - checkout (new order) ======================

    def test_checkout_creates_new_order_for_buyer(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get([self._cart_item()])
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, _ = self._checkout()

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert order.buyer_id() == "buyer-profile-1"
        assert order.status() == OrderStatus.PENDING

    def test_checkout_snapshots_cart_items_on_order(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get([self._cart_item(product_id="7", quantity=2, unit_price=150.0)])
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, _ = self._checkout()

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert len(order.items()) == 1
        item = order.items()[0]
        assert item.product_id() == "7"
        assert item.seller_id() == "seller-1"
        assert item.title() == "Running shoes"
        assert item.quantity() == 2
        assert item.unit_price() == Decimal("150.0")

    def test_checkout_calculates_total_amount_from_cart(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get(
            [
                self._cart_item(product_id="7", quantity=2, unit_price=150.0),
                self._cart_item(
                    product_id="13", seller_id="seller-2", quantity=1, unit_price=200.0
                ),
            ]
        )
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, _ = self._checkout()

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert order.total_amount() == Decimal("500.0")  # 2×150 + 1×200

    def test_checkout_returns_order_id_and_payment_link(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get([self._cart_item()])
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert isinstance(order_id, int)
        assert payment_link == self._PAYMENT_LINK

    def test_checkout_raises_conflict_when_stock_insufficient(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
    ) -> None:
        mock_cart_get([self._cart_item()])
        mock_stock_lock(status_code=409)

        with pytest.raises(ConflictError):
            self._checkout()

    def test_checkout_raises_service_unavailable_when_cart_fails(
        self,
        mock_cart_get: Callable,
    ) -> None:
        mock_cart_get([], status_code=500)

        with pytest.raises(ServiceUnavailableError):
            self._checkout()

    def test_checkout_raises_service_unavailable_when_payments_fails(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get([self._cart_item()])
        mock_stock_lock()
        mock_payments_create_session(status_code=500)

        with pytest.raises(ServiceUnavailableError):
            self._checkout()

    # ====================== TESTS - checkout (resume) ======================

    def test_checkout_resumes_from_stock_lock_pending_and_retries_lock(
        self,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        order = self._order_in(OrderStatus.STOCK_LOCK_PENDING)
        self._order_item_for(order)
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert order_id == order.id()
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

    def test_checkout_resumes_from_stock_locked_and_skips_lock(
        self,
        mock_payments_create_session: Callable,
    ) -> None:
        order = self._order_in(OrderStatus.STOCK_LOCKED)
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert order_id == order.id()
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

    def test_checkout_resumes_from_payment_link_pending_and_retries_create_session(
        self,
        mock_payments_create_session: Callable,
    ) -> None:
        order = self._order_in(OrderStatus.PAYMENT_LINK_PENDING)
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert order_id == order.id()
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

    def test_checkout_resumes_from_pending_and_returns_payment_link_idempotently(
        self,
        mock_payments_create_session: Callable,
    ) -> None:
        order = self._order_in(OrderStatus.PENDING)
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert order_id == order.id()
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

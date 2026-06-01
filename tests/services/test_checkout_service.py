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
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.repositories.order_repository import OrderRepository
from app.services.checkout_service import CheckoutService
from app.services.fulfillment_service import FulfillmentService
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole
from app.services.order_service import OrderService


class TestCheckoutService:
    # ====================== SET UP / TEAR DOWN ======================

    _PAYMENT_LINK = "https://checkout.stripe.com/pay/test_abc123"
    _SUCCESS_URL = "https://app.bazaar.com/success"
    _CANCEL_URL = "https://app.bazaar.com/cancel"

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._order_repo = OrderRepository(db=db_session)
        self._service = CheckoutService(
            order_service=OrderService(db_session=db_session),
            fulfillment_service=FulfillmentService(db_session=db_session),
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

    # ====================== TESTS - checkout (resume desde PENDING) ======================

    def test_checkout_resumes_when_lock_failed_on_first_attempt(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get([self._cart_item()])
        mock_stock_lock(status_code=500)
        with pytest.raises(ServiceUnavailableError):
            self._checkout()

        # Segundo intento: lock idempotente + payments exitoso
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert isinstance(order_id, int)
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

    def test_checkout_resumes_when_payments_failed_after_lock_on_first_attempt(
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

        # Segundo intento: lock idempotente (no-op) + payments exitoso
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert isinstance(order_id, int)
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

    # ====================== TESTS - checkout (resume desde PENDING) ======================

    def test_checkout_resumes_from_pending_and_returns_existing_payment_link_idempotently(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
    ) -> None:
        mock_cart_get([self._cart_item()])
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)
        order_id, _ = self._checkout()

        # Segundo intento: lock idempotente (no-op) + Pagos devuelve el mismo link
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)

        _, payment_link = self._checkout()

        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING  # type: ignore[union-attr]

    # ====================== TESTS - handle_payment_callback ======================

    def _pending_order_id(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        cart_items: list[CartItem] | None = None,
    ) -> int:
        mock_cart_get(cart_items or [self._cart_item()])
        mock_stock_lock()
        mock_payments_create_session(self._PAYMENT_LINK)
        order_id, _ = self._checkout()
        return order_id

    def test_handle_payment_callback_confirmed_advances_order_to_confirmed(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED", event_id="evt-1")

        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.CONFIRMED  # type: ignore[union-attr]

    def test_handle_payment_callback_confirmed_creates_one_fulfillment_per_seller(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        items = [
            self._cart_item(seller_id="seller-1"),
            self._cart_item(product_id="8", seller_id="seller-2"),
        ]
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, items
        )
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED", event_id="evt-1")

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        fulfillments = order.fulfillments()
        assert len(fulfillments) == 2
        assert {f.seller_id() for f in fulfillments} == {"seller-1", "seller-2"}

    def test_handle_payment_callback_confirmed_clears_cart(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED", event_id="evt-1")

        # pytest_httpx verifica que el mock fue consumido: DELETE /carts/me fue llamado

    def test_handle_payment_callback_rejected_advances_order_to_rejected(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_stock_release(order_id)

        self._service.handle_payment_callback(order_id, result="REJECTED", event_id="evt-1")

        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.REJECTED  # type: ignore[union-attr]

    def test_handle_payment_callback_rejected_releases_stock(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_stock_release(order_id)

        self._service.handle_payment_callback(order_id, result="REJECTED", event_id="evt-1")

        # pytest_httpx verifica que el mock fue consumido: DELETE stock-locks/{order_id} fue llamado

    def test_handle_payment_callback_is_noop_when_already_confirmed(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_cart_clear()
        self._service.handle_payment_callback(order_id, result="CONFIRMED", event_id="evt-1")

        self._service.handle_payment_callback(order_id, result="CONFIRMED", event_id="evt-2")

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert order.status() == OrderStatus.CONFIRMED
        assert len(order.fulfillments()) == 1

    def test_handle_payment_callback_is_noop_when_already_rejected(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_stock_release: Callable,
    ) -> None:
        order_id = self._pending_order_id(
            mock_cart_get, mock_stock_lock, mock_payments_create_session
        )
        mock_stock_release(order_id)
        self._service.handle_payment_callback(order_id, result="REJECTED", event_id="evt-1")

        self._service.handle_payment_callback(order_id, result="REJECTED", event_id="evt-2")

        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.REJECTED  # type: ignore[union-attr]

    def test_handle_payment_callback_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError):
            self._service.handle_payment_callback(9999, result="CONFIRMED", event_id="evt-1")

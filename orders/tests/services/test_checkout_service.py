import json
import re
from collections.abc import Callable, Generator
from decimal import Decimal

import pytest
from pytest_httpx import HTTPXMock
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.clients.cart_client import CartClient
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.models.cart_item import CartItem
from app.clients.notifications_client import NotificationsClient
from app.clients.payments_client import PaymentsClient
from app.clients.products_client import ProductsClient
from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.checkout_service import CheckoutService
from app.services.fulfillment_service import FulfillmentService
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole
from app.services.order_service import OrderService
from tests.test_resources.response_builders.cart_api import CartAPIResponseBuilder
from tests.test_resources.response_builders.notifications_api import NotificationsAPIResponseBuilder
from tests.test_resources.response_builders.payments_api import PaymentsAPIResponseBuilder
from tests.test_resources.response_builders.products_api import (
    ProductsAPIResponseBuilder,
)


class TestCheckoutService:
    # ====================== SET UP / TEAR DOWN ====================== #

    _PAYMENT_LINK = "https://checkout.stripe.com/pay/test_abc123"
    _SUCCESS_URL = "https://app.bazaar.com/success"
    _CANCEL_URL = "https://app.bazaar.com/cancel"

    @pytest.fixture(autouse=True)
    def setup(
        self,
        cart_api: CartAPIResponseBuilder,
        products_api: ProductsAPIResponseBuilder,
        payments_api: PaymentsAPIResponseBuilder,
        notifications_api: NotificationsAPIResponseBuilder,
        db_session: Session,
    ) -> Generator[None, None, None]:
        self._cart_api = cart_api
        self._products_api = products_api
        self._payments_api = payments_api
        self._notifications_api = notifications_api
        self._db_session = db_session
        self._order_repo = OrderRepository(db=db_session)
        self._service = self._service_with_max_pending(5)
        yield

    # ====================== HELPERS ====================== #

    def _buyer_id(self) -> str:
        return "1"

    def _other_buyer_id(self) -> str:
        return "buyer-profile-2"

    def _seller_id(self) -> str:
        return "seller-1"

    def _other_seller_id(self) -> str:
        return "seller-2"

    def _buyer(self, profile_id: str | None = None) -> User:
        profile_id = profile_id or self._buyer_id()
        return User(
            user_id=f"firebase-uid-{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    def _cart_item(
        self,
        product_id: str = "7",
        seller_id: str | None = None,
        quantity: int = 2,
        unit_price: float = 150.0,
    ) -> CartItem:
        return CartItem(
            product_id=product_id,
            seller_id=seller_id or self._seller_id(),
            title="Running shoes",
            quantity=quantity,
            unit_price=unit_price,
        )

    def _service_with_max_pending(self, max_pending_orders_per_buyer: int) -> CheckoutService:
        return CheckoutService(
            order_service=OrderService(db_session=self._db_session),
            fulfillment_service=FulfillmentService(
                db_session=self._db_session,
                notifications_client=NotificationsClient(
                    base_url=environment_configuration.notifications_service_url,
                    timeout_seconds=5.0,
                    id_token_provider=GoogleIdTokenProvider(),
                ),
            ),
            cart_client=CartClient(
                base_url=environment_configuration.cart_service_url,
                timeout_seconds=5.0,
                id_token_provider=GoogleIdTokenProvider(),
            ),
            products_client=ProductsClient(
                base_url=environment_configuration.products_service_url,
                timeout_seconds=5.0,
                id_token_provider=GoogleIdTokenProvider(),
            ),
            payments_client=PaymentsClient(
                base_url=environment_configuration.payments_service_url,
                timeout_seconds=5.0,
                id_token_provider=GoogleIdTokenProvider(),
            ),
            notifications_client=NotificationsClient(
                base_url=environment_configuration.notifications_service_url,
                timeout_seconds=5.0,
                id_token_provider=GoogleIdTokenProvider(),
            ),
            max_pending_orders_per_buyer=max_pending_orders_per_buyer,
        )

    def _checkout(
        self, buyer: User | None = None, service: CheckoutService | None = None
    ) -> tuple[int, str]:
        return (service or self._service).checkout(
            buyer=buyer or self._buyer(),
            shipping_address="Av. Corrientes 1234, CABA",
            success_url=self._SUCCESS_URL,
            cancel_url=self._CANCEL_URL,
        )

    def _pending_order_id(self, cart_items: list[CartItem] | None = None) -> int:
        self._cart_api.configure(items=cart_items or [self._cart_item()])
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        order_id, _ = self._checkout()
        return order_id

    def _rejected_order_for_buyer(self) -> Order:
        orders, _ = self._order_repo.list_by_buyer(self._buyer_id(), OrderStatus.REJECTED, 10, 0)
        return orders[0]

    # ====================== TESTS - checkout (new order) ====================== #

    def test_checkout_creates_new_order_for_buyer(self) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)

        order_id, _ = self._checkout()

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert order.buyer_id() == self._buyer_id()
        assert order.status() == OrderStatus.PENDING

    def test_checkout_snapshots_cart_items_on_order(self) -> None:
        self._cart_api.configure(
            items=[self._cart_item(product_id="7", quantity=2, unit_price=150.0)]
        )
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)

        order_id, _ = self._checkout()

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert len(order.items()) == 1
        item = order.items()[0]
        assert item.product_id() == "7"
        assert item.seller_id() == self._seller_id()
        assert item.title() == "Running shoes"
        assert item.quantity() == 2
        assert item.unit_price() == Decimal("150.0")

    def test_checkout_calculates_total_amount_from_cart(self) -> None:
        self._cart_api.configure(
            items=[
                self._cart_item(product_id="7", quantity=2, unit_price=150.0),
                self._cart_item(
                    product_id="13", seller_id="seller-2", quantity=1, unit_price=200.0
                ),
            ]
        )
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)

        order_id, _ = self._checkout()

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert order.total_amount() == Decimal("500.0")  # 2×150 + 1×200

    def test_checkout_returns_order_id_and_payment_link(self) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert isinstance(order_id, int)
        assert payment_link == self._PAYMENT_LINK

    def test_checkout_raises_conflict_when_stock_insufficient(self) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._products_api.configure_lock(status_code=409)

        with pytest.raises(ConflictError, match="Insufficient stock"):
            self._checkout()

        rejected_order = self._rejected_order_for_buyer()
        assert rejected_order.status() == OrderStatus.REJECTED
        assert rejected_order.status_history()[0].actor_type() == OrderActorType.PRODUCTS_SERVICE

    def test_checkout_creates_new_order_when_retried_after_stock_conflict(self) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._products_api.configure_lock(status_code=409)
        with pytest.raises(ConflictError):
            self._checkout()
        rejected_order_id = self._rejected_order_for_buyer().id()

        self._products_api.configure_lock(status_code=204)
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        order_id, payment_link = self._checkout()

        assert order_id != rejected_order_id
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(rejected_order_id).status() == OrderStatus.REJECTED
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING

    def test_checkout_raises_service_unavailable_when_cart_fails(self) -> None:
        self._cart_api.configure(status_code=500)

        with pytest.raises(ServiceUnavailableError, match="Cart service returned status 500"):
            self._checkout()

    def test_checkout_always_creates_a_new_order(self) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        first_order_id, _ = self._checkout()

        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        second_order_id, _ = self._checkout()

        assert first_order_id != second_order_id
        assert self._order_repo.get_by_id(first_order_id).status() == OrderStatus.PENDING
        assert self._order_repo.get_by_id(second_order_id).status() == OrderStatus.PENDING

    # ====================== TESTS - checkout (sin resume) ====================== #

    def test_checkout_rejects_order_and_creates_new_one_when_lock_fails_with_service_unavailable(
        self,
    ) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._products_api.configure_lock(status_code=500)
        with pytest.raises(ServiceUnavailableError):
            self._checkout()
        rejected_order_id = self._rejected_order_for_buyer().id()

        # Segundo intento: orden nueva, lock exitoso + payments exitoso
        self._products_api.configure_lock(status_code=204)
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)

        order_id, payment_link = self._checkout()

        assert order_id != rejected_order_id
        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(rejected_order_id).status() == OrderStatus.REJECTED
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING

    def test_checkout_rejects_order_and_releases_stock_when_payments_fails(
        self, httpx_mock: HTTPXMock
    ) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._payments_api.configure(status_code=500)
        httpx_mock.add_response(
            url=re.compile(self._products_api.release_url_pattern()),
            method="DELETE",
            status_code=204,
        )

        with pytest.raises(ServiceUnavailableError, match="Payments service returned status 500"):
            self._checkout()

        rejected_order = self._rejected_order_for_buyer()
        assert rejected_order.status() == OrderStatus.REJECTED
        assert rejected_order.status_history()[0].actor_type() == OrderActorType.PAYMENT_SERVICE

    # ====================== TESTS - checkout (tope de pendientes) ====================== #

    def test_checkout_raises_conflict_when_buyer_reaches_max_pending_orders(self) -> None:
        limited_service = self._service_with_max_pending(2)
        self._cart_api.configure(items=[self._cart_item()])
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        self._checkout(service=limited_service)
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        self._checkout(service=limited_service)

        with pytest.raises(ConflictError, match="maximum number of pending orders"):
            self._checkout(service=limited_service)

    # ====================== TESTS - request_payment_link_for_order ====================== #

    def test_request_payment_link_for_order_returns_payment_link(self) -> None:
        self._cart_api.configure(items=[self._cart_item()])
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)
        order_id, _ = self._checkout()
        self._payments_api.configure(payment_url=self._PAYMENT_LINK)

        payment_link = self._service.request_payment_link_for_order(
            buyer=self._buyer(),
            order_id=order_id,
            success_url=self._SUCCESS_URL,
            cancel_url=self._CANCEL_URL,
        )

        assert payment_link == self._PAYMENT_LINK
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING

    def test_request_payment_link_raises_permissions_error_when_not_owner(
        self,
    ) -> None:
        order_id = self._pending_order_id()

        with pytest.raises(PermissionsError):
            self._service.request_payment_link_for_order(
                buyer=self._buyer(profile_id=self._other_buyer_id()),
                order_id=order_id,
                success_url=self._SUCCESS_URL,
                cancel_url=self._CANCEL_URL,
            )

    def test_request_payment_link_for_order_raises_conflict_when_order_not_pending(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()
        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        with pytest.raises(ConflictError, match="Cannot request payment for order"):
            self._service.request_payment_link_for_order(
                buyer=self._buyer(),
                order_id=order_id,
                success_url=self._SUCCESS_URL,
                cancel_url=self._CANCEL_URL,
            )

    def test_request_payment_link_for_order_leaves_order_pending_when_payments_fails(self) -> None:
        order_id = self._pending_order_id()
        self._payments_api.configure(status_code=500)

        with pytest.raises(ServiceUnavailableError, match="Payments service returned status 500"):
            self._service.request_payment_link_for_order(
                buyer=self._buyer(),
                order_id=order_id,
                success_url=self._SUCCESS_URL,
                cancel_url=self._CANCEL_URL,
            )

        # Sin mock de release registrado: si el código llamara a Productos, pytest_httpx fallaría.
        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.PENDING

    # ====================== TESTS - handle_payment_callback ====================== #

    def test_handle_payment_callback_confirmed_advances_order_to_confirmed(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.CONFIRMED

    def test_handle_payment_callback_confirmed_creates_one_fulfillment_per_seller(
        self, mock_cart_clear: Callable
    ) -> None:
        items = [
            self._cart_item(seller_id="seller-1"),
            self._cart_item(product_id="8", seller_id="seller-2"),
        ]
        order_id = self._pending_order_id(items)
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        fulfillments = order.fulfillments()
        assert len(fulfillments) == 2
        assert {f.seller_id() for f in fulfillments} == {self._seller_id(), self._other_seller_id()}

    def test_handle_payment_callback_confirmed_clears_cart(self, mock_cart_clear: Callable) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        # pytest_httpx verifica que el mock fue consumido: DELETE /carts/me fue llamado

    def test_handle_payment_callback_rejected_advances_order_to_rejected(
        self, mock_stock_release: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id)

        self._service.handle_payment_callback(order_id, result="REJECTED")

        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.REJECTED

    def test_handle_payment_callback_rejected_releases_stock(
        self, mock_stock_release: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id)

        self._service.handle_payment_callback(order_id, result="REJECTED")

        # pytest_httpx verifica que el mock fue consumido: DELETE stock-locks/{order_id} fue llamado

    def test_handle_payment_callback_is_noop_when_already_confirmed(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()
        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        order = self._order_repo.get_by_id(order_id)
        assert order is not None
        assert order.status() == OrderStatus.CONFIRMED
        assert len(order.fulfillments()) == 1

    def test_handle_payment_callback_is_noop_when_already_rejected(
        self, mock_stock_release: Callable
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id)
        self._service.handle_payment_callback(order_id, result="REJECTED")

        self._service.handle_payment_callback(order_id, result="REJECTED")

        assert self._order_repo.get_by_id(order_id).status() == OrderStatus.REJECTED

    def test_handle_payment_callback_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError):
            self._service.handle_payment_callback(9999, result="CONFIRMED")

    def test_handle_payment_callback_confirmed_sends_notification_to_buyer(
        self, mock_cart_clear: Callable, httpx_mock: HTTPXMock
    ) -> None:
        order_id = self._pending_order_id()
        mock_cart_clear()

        self._service.handle_payment_callback(order_id, result="CONFIRMED")

        notification_requests = httpx_mock.get_requests(
            url=self._notifications_api.url(), method="POST"
        )
        assert len(notification_requests) == 1
        assert json.loads(notification_requests[0].content) == {
            "tag": "CONFIRMED",
            "orderId": str(order_id),
            "profileId": self._buyer_id(),
        }

    def test_handle_payment_callback_rejected_sends_notification_to_buyer(
        self, mock_stock_release: Callable, httpx_mock: HTTPXMock
    ) -> None:
        order_id = self._pending_order_id()
        mock_stock_release(order_id)

        self._service.handle_payment_callback(order_id, result="REJECTED")

        notification_requests = httpx_mock.get_requests(
            url=self._notifications_api.url(), method="POST"
        )
        assert len(notification_requests) == 1
        assert json.loads(notification_requests[0].content) == {
            "tag": "REJECTED",
            "orderId": str(order_id),
            "profileId": self._buyer_id(),
        }

import json
from collections.abc import Callable, Generator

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
from app.repositories.fulfillment_repository import FulfillmentRepository
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.checkout_service import CheckoutService
from app.services.fulfillment_service import FulfillmentService
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole
from app.services.order_service import OrderService
from tests.test_resources.response_builders.cart_api import CartAPIResponseBuilder
from tests.test_resources.response_builders.notifications_api import NotificationsAPIResponseBuilder
from tests.test_resources.response_builders.payments_api import PaymentsAPIResponseBuilder
from tests.test_resources.response_builders.products_api import (
    ProductsAPIResponseBuilder,
)


class TestFulfillmentService:
    # ====================== SET UP / TEAR DOWN ====================== #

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
        _notifications_client = NotificationsClient(
            base_url=environment_configuration.notifications_service_url,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )
        self._service = FulfillmentService(
            db_session=db_session,
            notifications_client=_notifications_client,
        )
        self._order_repo = OrderRepository(db=db_session)
        self._fulfillment_repo = FulfillmentRepository(db=db_session)
        self._checkout_service = CheckoutService(
            order_service=OrderService(db_session=db_session),
            fulfillment_service=FulfillmentService(
                db_session=db_session,
                notifications_client=_notifications_client,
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
            notifications_client=_notifications_client,
            max_pending_orders_per_buyer=5,
        )
        yield

    # ====================== HELPERS ====================== #

    def _seller_id(self) -> str:
        return "seller_001"

    def _other_seller_id(self) -> str:
        return "seller_002"

    def _buyer_id(self, n: int = 1) -> str:
        return f"buyer_00{n}"

    def _sale_for(
        self,
        mock_cart_clear: Callable,
        seller_id: str | None = None,
        buyer_id: str | None = None,
    ) -> Fulfillment:
        seller_id = seller_id or self._seller_id()
        buyer_id = buyer_id or self._buyer_id()
        self._cart_api.configure(
            items=[
                CartItem(
                    product_id="7",
                    seller_id=seller_id,
                    title="Remera manga corta",
                    quantity=2,
                    unit_price=75.0,
                )
            ]
        )
        order_id, _ = self._checkout_service.checkout(
            buyer=self._buyer(buyer_id),
            shipping_address="Av. Corrientes 1234, CABA",
            success_url="https://example.com/success",
            cancel_url="https://example.com/cancel",
        )
        mock_cart_clear()
        self._checkout_service.handle_payment_callback(order_id, "CONFIRMED")
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise Exception(f"Order {order_id} not found in test helper")
        return next(f for f in order.fulfillments() if f.seller_id() == seller_id)

    def _delivered_sale_for(
        self,
        mock_cart_clear: Callable,
        seller_id: str | None = None,
        buyer_id: str | None = None,
    ) -> Fulfillment:
        seller_id = seller_id or self._seller_id()
        buyer_id = buyer_id or self._buyer_id()
        fulfillment = self._sale_for(mock_cart_clear, seller_id=seller_id, buyer_id=buyer_id)
        self._service.prepare(fulfillment.id(), self._seller(seller_id))
        self._service.ship(fulfillment.id(), self._seller(seller_id), tracking_code=None)
        self._service.confirm_delivery(fulfillment.id(), self._buyer(buyer_id))
        return self._fulfillment_repo.get_by_id(fulfillment.id())

    def _seller(self, profile_id: str = "seller_001") -> User:
        return User(
            user_id=f"uid_{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    def _buyer(self, profile_id: str = "buyer_001") -> User:
        return User(
            user_id=f"uid_{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    def _admin(self) -> User:
        return User(
            user_id="uid_admin",
            user_profile_id="admin_001",
            user_role=UserRole.ADMIN,
        )

    def _order(
        self,
        mock_cart_clear: Callable,
        buyer_id: str = "buyer_001",
    ) -> Order:
        self._cart_api.configure(
            items=[
                CartItem(
                    product_id="7",
                    seller_id="seller_001",
                    title="Remera manga corta",
                    quantity=2,
                    unit_price=75.0,
                )
            ]
        )
        order_id, _ = self._checkout_service.checkout(
            buyer=self._buyer(buyer_id),
            shipping_address="Av. Corrientes 1234, CABA",
            success_url="https://example.com/success",
            cancel_url="https://example.com/cancel",
        )
        mock_cart_clear()
        self._checkout_service.handle_payment_callback(order_id, "CONFIRMED")
        return self._order_repo.get_by_id(order_id)

    def _fulfillment_in(
        self,
        order: Order,
        status: FulfillmentStatus,
        seller_id: str = "seller_001",
    ) -> Fulfillment:
        fulfillment = next(f for f in order.fulfillments() if f.seller_id() == seller_id)
        if status == FulfillmentStatus.CONFIRMED:
            return fulfillment
        seller = self._seller(seller_id)
        self._service.prepare(fulfillment.id(), seller)
        if status == FulfillmentStatus.SHIPPED:
            self._service.ship(fulfillment.id(), seller, tracking_code=None)
        elif status == FulfillmentStatus.DELIVERED:
            self._service.ship(fulfillment.id(), seller, tracking_code=None)
            self._service.confirm_delivery(fulfillment.id(), self._buyer())
        return self._fulfillment_repo.get_by_id(fulfillment.id())

    # ====================== TESTS - get_fulfillment ====================== #

    def test_get_fulfillment_returns_fulfillment_for_owner_seller(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        result = self._service.get_fulfillment(fulfillment.id(), seller_id="seller_001")

        assert result.id() == fulfillment.id()
        assert result.seller_id() == "seller_001"

    def test_get_fulfillment_raises_not_found_when_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Fulfillment 9999 not found"):
            self._service.get_fulfillment(9999, seller_id="seller_001")

    def test_get_fulfillment_raises_permissions_error_when_not_owner(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(PermissionsError):
            self._service.get_fulfillment(fulfillment.id(), seller_id="other_seller")

    # ====================== TESTS - prepare ====================== #

    def test_prepare_fulfillment_delegates_to_model_and_persists(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        result = self._service.prepare(fulfillment.id(), self._seller())

        assert result.status() == FulfillmentStatus.PREPARING

    def test_prepare_fulfillment_raises_permissions_error_when_not_owner_seller(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(PermissionsError):
            self._service.prepare(fulfillment.id(), self._seller("other_seller"))

    def test_prepare_fulfillment_propagates_conflict_error_when_not_in_confirmed(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        with pytest.raises(ConflictError, match="Cannot advance to PREPARING from PREPARING"):
            self._service.prepare(fulfillment.id(), self._seller())

    def test_prepare_fulfillment_sends_preparing_notification_to_buyer(
        self, mock_cart_clear: Callable, httpx_mock: HTTPXMock
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        self._service.prepare(fulfillment.id(), self._seller())

        all_notification_requests = httpx_mock.get_requests(
            url=self._notifications_api.url(), method="POST"
        )
        preparing_requests = [
            r for r in all_notification_requests if json.loads(r.content)["tag"] == "PREPARING"
        ]
        assert len(preparing_requests) == 1
        assert json.loads(preparing_requests[0].content)["orderId"] == str(order.id())

    # ====================== TESTS - ship ====================== #

    def test_ship_fulfillment_delegates_to_model_with_tracking_code(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        result = self._service.ship(fulfillment.id(), self._seller(), tracking_code="TRK-123")

        assert result.status() == FulfillmentStatus.SHIPPED
        assert result.tracking_code() == "TRK-123"

    def test_ship_fulfillment_works_without_tracking_code(self, mock_cart_clear: Callable) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        result = self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

        assert result.status() == FulfillmentStatus.SHIPPED
        assert result.tracking_code() is None

    def test_ship_fulfillment_propagates_conflict_error_when_not_in_preparing(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to SHIPPED from CONFIRMED"):
            self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

    def test_ship_fulfillment_sends_shipped_notification_to_buyer(
        self, mock_cart_clear: Callable, httpx_mock: HTTPXMock
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

        all_notification_requests = httpx_mock.get_requests(
            url=self._notifications_api.url(), method="POST"
        )
        shipped_requests = [
            r for r in all_notification_requests if json.loads(r.content)["tag"] == "SHIPPED"
        ]
        assert len(shipped_requests) == 1
        assert json.loads(shipped_requests[0].content)["orderId"] == str(order.id())

    # ====================== TESTS - confirm_delivery ====================== #

    def test_confirm_delivery_delegates_to_model_and_persists(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        result = self._service.confirm_delivery(fulfillment.id(), self._buyer())

        assert result.status() == FulfillmentStatus.DELIVERED

    def test_confirm_delivery_propagates_permissions_error_when_not_buyer_of_order(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        with pytest.raises(PermissionsError):
            self._service.confirm_delivery(fulfillment.id(), self._buyer("other_buyer"))

    def test_confirm_delivery_propagates_conflict_error_when_not_in_shipped(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot confirm delivery from CONFIRMED"):
            self._service.confirm_delivery(fulfillment.id(), self._buyer())

    # ====================== TESTS - get_order_history ====================== #

    def test_get_order_history_returns_empty_when_no_transitions(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)

        events = self._service.get_order_history(order.id(), self._buyer())

        # El checkout genera 1 evento de orden (PENDING → CONFIRMED); no hay eventos de fulfillment
        assert len(events) == 1
        assert events[0].level == "order"
        assert events[0].to_status == "CONFIRMED"

    def test_get_order_history_merges_order_and_fulfillment_histories(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)
        self._service.prepare(fulfillment.id(), self._seller())

        events = self._service.get_order_history(order.id(), self._buyer())

        assert len(events) == 2
        levels = {e.level for e in events}
        assert "order" in levels
        assert "fulfillment" in levels
        order_event = next(e for e in events if e.level == "order")
        fulfillment_event = next(e for e in events if e.level == "fulfillment")
        assert order_event.to_status == "CONFIRMED"
        assert fulfillment_event.to_status == "PREPARING"

    def test_get_order_history_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Order 9999 not found"):
            self._service.get_order_history(9999, self._buyer())

    def test_get_order_history_raises_permissions_error_when_buyer_is_not_owner(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear)

        with pytest.raises(PermissionsError):
            self._service.get_order_history(order.id(), self._buyer("other_buyer"))

    # ====================== TESTS - admin_get_order_history ====================== #

    def test_admin_get_order_history_returns_events_for_any_order(
        self, mock_cart_clear: Callable
    ) -> None:
        order = self._order(mock_cart_clear, buyer_id="buyer_042")
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)
        self._service.prepare(fulfillment.id(), self._seller())

        events = self._service.admin_get_order_history(self._admin(), order.id())

        assert len(events) == 2
        assert {event.level for event in events} == {"order", "fulfillment"}

    def test_admin_get_order_history_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Order 9999 not found"):
            self._service.admin_get_order_history(self._admin(), 9999)

    def test_admin_get_order_history_rejects_non_admin(self, mock_cart_clear: Callable) -> None:
        order = self._order(mock_cart_clear)

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._service.admin_get_order_history(self._buyer(), order.id())

    # ====================== TESTS - list_my_sales ====================== #

    def test_list_my_sales_returns_only_seller_fulfillments(
        self, mock_cart_clear: Callable
    ) -> None:
        expected_sale = self._sale_for(mock_cart_clear)
        self._sale_for(
            mock_cart_clear,
            seller_id=self._other_seller_id(),
            buyer_id=self._buyer_id(2),
        )

        sales, total = self._service.list_my_sales(
            seller_id=self._seller_id(), status=None, page=1, page_size=20
        )

        assert total == 1
        assert len(sales) == 1
        returned_sale = sales[0]
        assert returned_sale.id() == expected_sale.id()
        assert returned_sale.seller_id() == self._seller_id()
        assert returned_sale.status() == FulfillmentStatus.CONFIRMED

    def test_list_my_sales_orders_by_created_at_desc(self, mock_cart_clear: Callable) -> None:
        first_sale = self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        second_sale = self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))

        sales, _ = self._service.list_my_sales(
            seller_id=self._seller_id(), status=None, page=1, page_size=20
        )

        assert sales[0].id() == second_sale.id()
        assert sales[1].id() == first_sale.id()

    def test_list_my_sales_filters_by_status(self, mock_cart_clear: Callable) -> None:
        confirmed_sale = self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        preparing_sale = self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))
        self._service.prepare(preparing_sale.id(), self._seller())

        sales, total = self._service.list_my_sales(
            seller_id=self._seller_id(), status=FulfillmentStatus.CONFIRMED, page=1, page_size=20
        )

        assert total == 1
        assert len(sales) == 1
        returned_sale = sales[0]
        assert returned_sale.id() == confirmed_sale.id()
        assert returned_sale.status() == FulfillmentStatus.CONFIRMED

    def test_list_my_sales_returns_correct_total(self, mock_cart_clear: Callable) -> None:
        self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))
        self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(3))

        _, total = self._service.list_my_sales(
            seller_id=self._seller_id(), status=None, page=1, page_size=2
        )

        assert total == 3

    def test_list_my_sales_returns_empty_when_no_sales(self) -> None:
        sales, total = self._service.list_my_sales(
            seller_id=self._seller_id(), status=None, page=1, page_size=20
        )

        assert sales == []
        assert total == 0

    # ====================== TESTS - count_transactions_by_seller ====================== #

    def test_count_transactions_by_seller_counts_only_delivered(
        self, mock_cart_clear: Callable
    ) -> None:
        self._delivered_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(2))

        count = self._service.count_transactions_by_seller(self._seller_id())

        assert count == 1

    def test_count_transactions_by_seller_returns_zero_when_no_delivered(
        self, mock_cart_clear: Callable
    ) -> None:
        self._sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))

        count = self._service.count_transactions_by_seller(self._seller_id())

        assert count == 0

    def test_count_transactions_by_seller_ignores_other_sellers(
        self, mock_cart_clear: Callable
    ) -> None:
        self._delivered_sale_for(mock_cart_clear, buyer_id=self._buyer_id(1))
        self._delivered_sale_for(
            mock_cart_clear,
            seller_id=self._other_seller_id(),
            buyer_id=self._buyer_id(2),
        )

        assert self._service.count_transactions_by_seller(self._seller_id()) == 1
        assert self._service.count_transactions_by_seller(self._other_seller_id()) == 1

    def test_count_transactions_by_seller_returns_zero_for_unknown_seller(self) -> None:
        assert self._service.count_transactions_by_seller("nonexistent_seller") == 0

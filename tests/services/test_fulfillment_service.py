from collections.abc import Callable, Generator

import pytest
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.clients.cart_client import CartClient
from app.clients.models.cart_item import CartItem
from app.clients.payments_client import PaymentsClient
from app.clients.products_stock_client import ProductsStockClient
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


class TestFulfillmentService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._db_session = db_session
        self._service = FulfillmentService(db_session=db_session)
        self._order_repo = OrderRepository(db=db_session)
        self._fulfillment_repo = FulfillmentRepository(db=db_session)
        self._checkout_service = CheckoutService(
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

    # ====================== HELPERS ====================== #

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

    def _order(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
        buyer_id: str = "buyer_001",
    ) -> Order:
        mock_cart_get(
            [
                CartItem(
                    product_id="7",
                    seller_id="seller_001",
                    title="Remera manga corta",
                    quantity=2,
                    unit_price=75.0,
                )
            ]
        )
        mock_stock_lock()
        mock_payments_create_session()
        order_id, _ = self._checkout_service.checkout(
            buyer=self._buyer(buyer_id),
            shipping_address="Av. Corrientes 1234, CABA",
            success_url="https://example.com/success",
            cancel_url="https://example.com/cancel",
        )
        mock_cart_clear()
        self._checkout_service.handle_payment_callback(order_id, "CONFIRMED", "evt-setup")
        return self._order_repo.get_by_id(order_id)  # type: ignore[return-value]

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
        return self._fulfillment_repo.get_by_id(fulfillment.id())  # type: ignore[return-value]

    # ====================== TESTS - get_fulfillment ====================== #

    def test_get_fulfillment_returns_fulfillment_for_owner_seller(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        result = self._service.get_fulfillment(fulfillment.id(), seller_id="seller_001")

        assert result.id() == fulfillment.id()
        assert result.seller_id() == "seller_001"

    def test_get_fulfillment_raises_not_found_when_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Fulfillment 9999 not found"):
            self._service.get_fulfillment(9999, seller_id="seller_001")

    def test_get_fulfillment_raises_permissions_error_when_not_owner(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(PermissionsError):
            self._service.get_fulfillment(fulfillment.id(), seller_id="other_seller")

    # ====================== TESTS - prepare ====================== #

    def test_prepare_fulfillment_delegates_to_model_and_persists(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        result = self._service.prepare(fulfillment.id(), self._seller())

        assert result.status() == FulfillmentStatus.PREPARING

    def test_prepare_fulfillment_raises_permissions_error_when_not_owner_seller(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(PermissionsError):
            self._service.prepare(fulfillment.id(), self._seller("other_seller"))

    def test_prepare_fulfillment_propagates_conflict_error_when_not_in_confirmed(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        with pytest.raises(ConflictError, match="Cannot advance to PREPARING from PREPARING"):
            self._service.prepare(fulfillment.id(), self._seller())

    # ====================== TESTS - ship ====================== #

    def test_ship_fulfillment_delegates_to_model_with_tracking_code(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        result = self._service.ship(fulfillment.id(), self._seller(), tracking_code="TRK-123")

        assert result.status() == FulfillmentStatus.SHIPPED
        assert result.tracking_code() == "TRK-123"

    def test_ship_fulfillment_works_without_tracking_code(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.PREPARING)

        result = self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

        assert result.status() == FulfillmentStatus.SHIPPED
        assert result.tracking_code() is None

    def test_ship_fulfillment_propagates_conflict_error_when_not_in_preparing(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot advance to SHIPPED from CONFIRMED"):
            self._service.ship(fulfillment.id(), self._seller(), tracking_code=None)

    # ====================== TESTS - confirm_delivery ====================== #

    def test_confirm_delivery_delegates_to_model_and_persists(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        result = self._service.confirm_delivery(fulfillment.id(), self._buyer())

        assert result.status() == FulfillmentStatus.DELIVERED

    def test_confirm_delivery_propagates_permissions_error_when_not_buyer_of_order(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.SHIPPED)

        with pytest.raises(PermissionsError):
            self._service.confirm_delivery(fulfillment.id(), self._buyer("other_buyer"))

    def test_confirm_delivery_propagates_conflict_error_when_not_in_shipped(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
        fulfillment = self._fulfillment_in(order, FulfillmentStatus.CONFIRMED)

        with pytest.raises(ConflictError, match="Cannot confirm delivery from CONFIRMED"):
            self._service.confirm_delivery(fulfillment.id(), self._buyer())

    # ====================== TESTS - get_order_history ====================== #

    def test_get_order_history_returns_empty_when_no_transitions(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )

        events = self._service.get_order_history(order.id(), self._buyer())

        # El checkout genera 1 evento de orden (PENDING → CONFIRMED); no hay eventos de fulfillment
        assert len(events) == 1
        assert events[0].level == "order"
        assert events[0].to_status == "CONFIRMED"

    def test_get_order_history_merges_order_and_fulfillment_histories(
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )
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
        self,
        mock_cart_get: Callable,
        mock_stock_lock: Callable,
        mock_payments_create_session: Callable,
        mock_cart_clear: Callable,
    ) -> None:
        order = self._order(
            mock_cart_get, mock_stock_lock, mock_payments_create_session, mock_cart_clear
        )

        with pytest.raises(PermissionsError):
            self._service.get_order_history(order.id(), self._buyer("other_buyer"))

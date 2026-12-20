from collections.abc import Generator
from datetime import datetime
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.notifications_client import NotificationsClient
from app.exceptions.domain_error import DomainError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.fulfillment_service import FulfillmentService
from app.services.models.metrics_interval import MetricsInterval
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.models.user_role import UserRole
from app.services.order_service import OrderService
from tests.test_resources.response_builders.notifications_api import NotificationsAPIResponseBuilder


class TestOrderService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(
        self,
        notifications_api: NotificationsAPIResponseBuilder,
        db_session: Session,
    ) -> Generator[None, None, None]:
        self._notifications_api = notifications_api
        self._db_session = db_session
        self._service = OrderService(db_session=db_session)
        self._repo = OrderRepository(db=db_session)

        yield

    # ====================== HELPERS ====================== #

    def _buyer_id(self) -> str:
        return "buyer_001"

    def _other_buyer_id(self) -> str:
        return "buyer_002"

    def _order(
        self,
        buyer_id: str | None = None,
        status: OrderStatus = OrderStatus.CONFIRMED,
        total_amount: Decimal = Decimal("100.00"),
    ) -> Order:
        buyer_id = buyer_id or self._buyer_id()
        order = self._service.create_pending_order(
            buyer_id=buyer_id,
            total_amount=total_amount,
            shipping_address="Av. Corrientes 1234, CABA",
        )
        if status == OrderStatus.CONFIRMED:
            self._service.confirm_order(order.id())
        elif status == OrderStatus.REJECTED:
            self._service.reject_order(order.id(), actor_type=OrderActorType.PAYMENT_SERVICE)
        return self._repo.get_by_id(order.id())

    def _admin(self) -> User:
        return User(user_id="uid_admin", user_profile_id="admin_001", user_role=UserRole.ADMIN)

    def _product_a_id(self) -> str:
        return "product_a"

    def _product_b_id(self) -> str:
        return "product_b"

    def _add_item(
        self,
        order: Order,
        product_id: str,
        quantity: int,
        title: str = "Item",
        seller_id: str = "seller_001",
        unit_price: Decimal = Decimal("10.00"),
    ) -> None:
        self._service.add_item_to_order(
            order_id=order.id(),
            seller_id=seller_id,
            product_id=product_id,
            title=title,
            quantity=quantity,
            unit_price=unit_price,
        )

    def _customer(self, profile_id: str = "buyer_001") -> User:
        return User(
            user_id=f"uid_{profile_id}",
            user_profile_id=profile_id,
            user_role=UserRole.CUSTOMER,
        )

    def _delivered_order(self, buyer_id: str | None = None, seller_id: str = "seller_001") -> Order:
        order = self._order(buyer_id=buyer_id, status=OrderStatus.CONFIRMED)
        fulfillment_service = FulfillmentService(
            db_session=self._db_session,
            notifications_client=NotificationsClient(
                base_url=environment_configuration.notifications_service_url,
                timeout_seconds=5.0,
                id_token_provider=GoogleIdTokenProvider(),
            ),
        )
        fulfillment = fulfillment_service.create_fulfillment_for_seller(order.id(), seller_id)
        seller = self._customer(seller_id)
        buyer = self._customer(order.buyer_id())
        fulfillment_service.prepare(fulfillment.id(), seller)
        fulfillment_service.ship(fulfillment.id(), seller, tracking_code=None)
        fulfillment_service.confirm_delivery(fulfillment.id(), buyer)
        return self._repo.get_by_id(order.id())

    # ====================== TESTS - list_my_orders ====================== #

    def test_list_my_orders_returns_orders_for_buyer(self) -> None:
        order = self._order()

        orders, total = self._service.list_my_orders(
            self._buyer_id(), status=None, page=1, page_size=20
        )

        assert total == 1
        returned_order = orders[0]
        assert returned_order.id() == order.id()
        assert returned_order.buyer_id() == self._buyer_id()

    def test_list_my_orders_excludes_other_buyers_orders(self) -> None:
        self._order(buyer_id=self._buyer_id())
        self._order(buyer_id=self._other_buyer_id())

        orders, total = self._service.list_my_orders(
            self._buyer_id(), status=None, page=1, page_size=20
        )

        assert total == 1
        assert orders[0].buyer_id() == self._buyer_id()

    def test_list_my_orders_filters_by_status(self) -> None:
        self._order(status=OrderStatus.CONFIRMED)
        self._order(status=OrderStatus.REJECTED)

        orders, total = self._service.list_my_orders(
            self._buyer_id(), status=OrderStatus.CONFIRMED, page=1, page_size=20
        )

        assert total == 1
        assert orders[0].status() == OrderStatus.CONFIRMED

    def test_list_my_orders_filters_by_delivered(self) -> None:
        self._order(status=OrderStatus.CONFIRMED)
        delivered = self._delivered_order()

        orders, total = self._service.list_my_orders(
            self._buyer_id(), status=OrderStatus.DELIVERED, page=1, page_size=20
        )

        assert total == 1
        assert orders[0].id() == delivered.id()
        assert orders[0].display_status() == OrderStatus.DELIVERED

    def test_list_my_orders_filters_by_confirmed_excludes_delivered(self) -> None:
        confirmed = self._order(status=OrderStatus.CONFIRMED)
        self._delivered_order()

        orders, total = self._service.list_my_orders(
            self._buyer_id(), status=OrderStatus.CONFIRMED, page=1, page_size=20
        )

        assert total == 1
        assert orders[0].id() == confirmed.id()
        assert orders[0].display_status() == OrderStatus.CONFIRMED

    def test_list_my_orders_returns_empty_when_no_orders(self) -> None:
        orders, total = self._service.list_my_orders(
            self._buyer_id(), status=None, page=1, page_size=20
        )

        assert orders == []
        assert total == 0

    def test_list_my_orders_returns_orders_ordered_by_created_at_desc(self) -> None:
        first = self._order()
        second = self._order()

        orders, _ = self._service.list_my_orders(
            self._buyer_id(), status=None, page=1, page_size=20
        )

        assert orders[0].id() == second.id()
        assert orders[1].id() == first.id()

    # ====================== TESTS - get_my_order ====================== #

    def test_get_my_order_returns_order_for_buyer(self) -> None:
        order = self._order()

        returned_order = self._service.get_my_order(order_id=order.id(), buyer_id=self._buyer_id())

        assert returned_order.id() == order.id()
        assert returned_order.buyer_id() == self._buyer_id()
        assert returned_order.shipping_address() == "Av. Corrientes 1234, CABA"

    def test_get_my_order_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Order 9999 not found"):
            self._service.get_my_order(order_id=9999, buyer_id=self._buyer_id())

    def test_get_my_order_raises_permissions_error_when_buyer_is_not_owner(self) -> None:
        order = self._order()

        with pytest.raises(
            PermissionsError,
            match=f"Order {order.id()} does not belong to buyer other_buyer",
        ):
            self._service.get_my_order(order_id=order.id(), buyer_id="other_buyer")

    # ====================== TESTS - admin_list_orders ====================== #

    def test_admin_list_orders_returns_all_orders_across_buyers(self) -> None:
        self._order(buyer_id="buyer_001")
        self._order(buyer_id="buyer_002")

        result, total = self._service.admin_list_orders(
            self._admin(), status=None, page=1, page_size=20
        )

        assert total == 2
        assert {order.buyer_id() for order in result} == {"buyer_001", "buyer_002"}

    def test_admin_list_orders_filters_by_status(self) -> None:
        self._order(buyer_id="buyer_001", status=OrderStatus.CONFIRMED)
        self._order(buyer_id="buyer_002", status=OrderStatus.REJECTED)

        result, total = self._service.admin_list_orders(
            self._admin(), status=OrderStatus.CONFIRMED, page=1, page_size=20
        )

        assert total == 1
        assert result[0].status() == OrderStatus.CONFIRMED

    def test_admin_list_orders_filters_by_delivered(self) -> None:
        self._order(buyer_id="buyer_001", status=OrderStatus.CONFIRMED)
        delivered = self._delivered_order(buyer_id="buyer_002")

        result, total = self._service.admin_list_orders(
            self._admin(), status=OrderStatus.DELIVERED, page=1, page_size=20
        )

        assert total == 1
        assert result[0].id() == delivered.id()
        assert result[0].display_status() == OrderStatus.DELIVERED

    def test_admin_list_orders_filters_by_confirmed_excludes_delivered(self) -> None:
        confirmed = self._order(buyer_id="buyer_001", status=OrderStatus.CONFIRMED)
        self._delivered_order(buyer_id="buyer_002")

        result, total = self._service.admin_list_orders(
            self._admin(), status=OrderStatus.CONFIRMED, page=1, page_size=20
        )

        assert total == 1
        assert result[0].id() == confirmed.id()
        assert result[0].display_status() == OrderStatus.CONFIRMED

    def test_admin_list_orders_returns_orders_ordered_by_created_at_desc(self) -> None:
        first = self._order(buyer_id="buyer_001")
        second = self._order(buyer_id="buyer_002")

        result, _ = self._service.admin_list_orders(
            self._admin(), status=None, page=1, page_size=20
        )

        assert result[0].id() == second.id()
        assert result[1].id() == first.id()

    def test_admin_list_orders_rejects_non_admin(self) -> None:
        with pytest.raises(PermissionsError, match="Admin role required"):
            self._service.admin_list_orders(self._customer(), status=None, page=1, page_size=20)

    def test_admin_list_orders_filters_by_order_id(self) -> None:
        self._order(buyer_id="buyer_001")
        target = self._order(buyer_id="buyer_002")

        result, total = self._service.admin_list_orders(
            self._admin(), status=None, page=1, page_size=20, order_id=str(target.id())
        )

        assert total == 1
        assert result[0].id() == target.id()

    def test_admin_list_orders_filters_by_order_id_matches_substring(self) -> None:
        for _ in range(9):
            self._order()
        target = self._order(buyer_id="buyer_with_id_containing_zero")

        result, total = self._service.admin_list_orders(
            self._admin(), status=None, page=1, page_size=20, order_id="0"
        )

        assert total == 1
        assert result[0].id() == target.id()

    def test_admin_list_orders_filters_by_order_id_returns_empty_when_not_found(self) -> None:
        self._order(buyer_id="buyer_001")

        result, total = self._service.admin_list_orders(
            self._admin(), status=None, page=1, page_size=20, order_id="999999"
        )

        assert total == 0
        assert result == []

    # ====================== TESTS - admin_get_order ====================== #

    def test_admin_get_order_returns_order_with_details(self) -> None:
        order = self._order(buyer_id="buyer_007")

        result = self._service.admin_get_order(self._admin(), order_id=order.id())

        assert result.id() == order.id()
        assert result.buyer_id() == "buyer_007"

    def test_admin_get_order_raises_not_found_when_order_does_not_exist(self) -> None:
        with pytest.raises(NotFoundError, match="Order 9999 not found"):
            self._service.admin_get_order(self._admin(), order_id=9999)

    def test_admin_get_order_rejects_non_admin(self) -> None:
        order = self._order(buyer_id="buyer_001")

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._service.admin_get_order(self._customer(), order_id=order.id())

    # ====================== TESTS - get_order_metrics ====================== #

    def _wide_range(self) -> tuple[datetime, datetime]:
        return datetime(2000, 1, 1), datetime(2999, 12, 31)

    def _today_interval_key(self) -> str:
        return datetime.now().strftime("%Y-%m-%d")

    def test_get_order_metrics_returns_total_distribution_and_evolution(self) -> None:
        self._order(buyer_id="buyer_001", status=OrderStatus.CONFIRMED)
        self._order(buyer_id="buyer_002", status=OrderStatus.CONFIRMED)
        self._order(buyer_id="buyer_003", status=OrderStatus.REJECTED)
        start_date, end_date = self._wide_range()

        metrics = self._service.get_order_metrics(
            self._admin(), start_date, end_date, MetricsInterval.DAILY
        )

        assert metrics.total_orders_overall() == 3
        assert metrics.orders_by_status() == {"CONFIRMED": 2, "REJECTED": 1}
        assert sum(metrics.orders_by_interval().values()) == 3

    def test_get_order_metrics_excludes_orders_outside_date_range(self) -> None:
        self._order(buyer_id="buyer_001", status=OrderStatus.CONFIRMED)

        metrics = self._service.get_order_metrics(
            self._admin(),
            datetime(2000, 1, 1),
            datetime(2000, 1, 2),
            MetricsInterval.DAILY,
        )

        assert metrics.total_orders_overall() == 0
        assert metrics.orders_by_status() == {}
        assert metrics.orders_by_interval() == {}

    def test_get_order_metrics_rejects_non_admin(self) -> None:
        start_date, end_date = self._wide_range()

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._service.get_order_metrics(
                self._customer(), start_date, end_date, MetricsInterval.DAILY
            )

    def test_get_order_metrics_raises_on_inverted_date_range(self) -> None:
        with pytest.raises(DomainError, match="End date must be greater than or equal"):
            self._service.get_order_metrics(
                self._admin(),
                datetime(2999, 1, 1),
                datetime(2000, 1, 1),
                MetricsInterval.DAILY,
            )

    def test_get_order_metrics_includes_amount_transacted_by_interval(self) -> None:
        self._order(buyer_id=self._buyer_id(), total_amount=Decimal("75.50"))
        self._order(buyer_id=self._other_buyer_id(), total_amount=Decimal("124.50"))
        start_date, end_date = self._wide_range()

        metrics = self._service.get_order_metrics(
            self._admin(), start_date, end_date, MetricsInterval.DAILY
        )

        assert metrics.amount_transacted_by_interval() == {
            self._today_interval_key(): Decimal("200.00")
        }

    def test_get_order_metrics_amount_by_interval_excludes_orders_outside_date_range(self) -> None:
        self._order(buyer_id=self._buyer_id(), total_amount=Decimal("500.00"))
        start_date, end_date = datetime(2000, 1, 1), datetime(2000, 1, 2)

        metrics = self._service.get_order_metrics(
            self._admin(), start_date, end_date, MetricsInterval.DAILY
        )

        assert metrics.amount_transacted_by_interval() == {}

    # ====================== TESTS - get_top_selling_products ====================== #

    def test_get_top_selling_products_returns_products_ordered_by_quantity_desc(self) -> None:
        order = self._order(buyer_id=self._buyer_id(), status=OrderStatus.CONFIRMED)
        self._add_item(order, product_id=self._product_a_id(), quantity=2, title="A")
        self._add_item(order, product_id=self._product_b_id(), quantity=5, title="B")
        start_date, end_date = self._wide_range()

        ranking, total = self._service.get_top_selling_products(
            self._admin(), start_date, end_date, page=1, page_size=20
        )

        assert total == 2
        assert ranking[0].product_id() == self._product_b_id()
        assert ranking[0].units_sold() == 5
        assert ranking[1].product_id() == self._product_a_id()
        assert ranking[1].units_sold() == 2

    def test_get_top_selling_products_excludes_orders_outside_date_range(self) -> None:
        order = self._order(buyer_id=self._buyer_id(), status=OrderStatus.CONFIRMED)
        self._add_item(order, product_id=self._product_a_id(), quantity=3)
        start_date, end_date = datetime(2000, 1, 1), datetime(2000, 1, 2)

        ranking, total = self._service.get_top_selling_products(
            self._admin(), start_date, end_date, page=1, page_size=20
        )

        assert total == 0
        assert ranking == []

    def test_get_top_selling_products_only_counts_confirmed_orders(self) -> None:
        confirmed_order = self._order(buyer_id=self._buyer_id(), status=OrderStatus.CONFIRMED)
        self._add_item(confirmed_order, product_id=self._product_a_id(), quantity=2)
        rejected_order = self._order(buyer_id=self._other_buyer_id(), status=OrderStatus.REJECTED)
        self._add_item(rejected_order, product_id=self._product_b_id(), quantity=10)
        start_date, end_date = self._wide_range()

        ranking, total = self._service.get_top_selling_products(
            self._admin(), start_date, end_date, page=1, page_size=20
        )

        assert total == 1
        assert ranking[0].product_id() == self._product_a_id()

    def test_get_top_selling_products_paginates_results(self) -> None:
        order = self._order(buyer_id=self._buyer_id(), status=OrderStatus.CONFIRMED)
        self._add_item(order, product_id=self._product_a_id(), quantity=5, title="A")
        self._add_item(order, product_id=self._product_b_id(), quantity=2, title="B")
        start_date, end_date = self._wide_range()

        ranking, total = self._service.get_top_selling_products(
            self._admin(), start_date, end_date, page=1, page_size=1
        )

        assert total == 2
        assert len(ranking) == 1
        assert ranking[0].product_id() == self._product_a_id()

    def test_get_top_selling_products_rejects_non_admin(self) -> None:
        start_date, end_date = self._wide_range()

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._service.get_top_selling_products(
                self._customer(), start_date, end_date, page=1, page_size=20
            )

    def test_get_top_selling_products_raises_on_inverted_date_range(self) -> None:
        with pytest.raises(DomainError, match="End date must be greater than or equal"):
            self._service.get_top_selling_products(
                self._admin(),
                datetime(2999, 1, 1),
                datetime(2000, 1, 1),
                page=1,
                page_size=20,
            )

from datetime import datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.exceptions.domain_error import DomainError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.repositories.order_repository import OrderRepository
from app.services.models.metrics_interval import MetricsInterval
from app.services.models.order_metrics_result import OrderMetricsResult
from app.services.models.order_status import OrderStatus
from app.services.models.user import User


class OrderService:
    # ====================== INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._order_repo = OrderRepository(db_session)

    # ====================== QUERYING ====================== #

    def list_my_orders(
        self,
        buyer_id: str,
        status: OrderStatus | None,
        page: int,
        page_size: int,
    ) -> tuple[list[Order], int]:
        limit = page_size
        offset = (page - 1) * page_size
        return self._order_repo.list_by_buyer(buyer_id, status, limit, offset)

    def get_my_order(self, order_id: int, buyer_id: str) -> Order:
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        if order.buyer_id() != buyer_id:
            raise PermissionsError(f"Order {order_id} does not belong to buyer {buyer_id}")
        return order

    def get_order_by_id(self, order_id: int) -> Order:
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        return order

    def get_active_pending_order_for_buyer(self, buyer_id: str) -> Order | None:
        return self._order_repo.get_active_by_buyer(buyer_id)

    # ====================== QUERYING - ADMIN ====================== #

    def admin_list_orders(
        self,
        user: User,
        status: OrderStatus | None,
        page: int,
        page_size: int,
    ) -> tuple[list[Order], int]:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        limit = page_size
        offset = (page - 1) * page_size
        return self._order_repo.list_all(status, limit, offset)

    def admin_get_order(self, user: User, order_id: int) -> Order:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        return order

    # ====================== QUERYING - METRICS ====================== #

    def get_order_metrics(
        self,
        user: User,
        start_date: datetime,
        end_date: datetime,
        interval: MetricsInterval,
    ) -> OrderMetricsResult:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        if end_date < start_date:
            raise DomainError("End date must be greater than or equal to start date")
        return self._order_repo.get_order_metrics(start_date, end_date, interval)

    # ====================== MANAGING ====================== #

    def create_pending_order(
        self,
        buyer_id: str,
        total_amount: Decimal,
        shipping_address: str,
    ) -> Order:
        return self._order_repo.save(
            Order(
                id=None,
                buyer_id=buyer_id,
                total_amount=total_amount,
                status=OrderStatus.PENDING,
                shipping_address=shipping_address,
            )
        )

    def add_item_to_order(
        self,
        order_id: int,
        seller_id: str,
        product_id: str,
        title: str,
        quantity: int,
        unit_price: Decimal,
    ) -> OrderItem:
        return self._order_repo.save_item(
            OrderItem(
                id=None,
                order_id=order_id,
                seller_id=seller_id,
                product_id=product_id,
                title=title,
                quantity=quantity,
                unit_price=unit_price,
            )
        )

    def confirm_order(self, order_id: int) -> None:
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        order.advance_to_confirmed()
        self._order_repo.save(order)

    def reject_order(self, order_id: int) -> None:
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        order.advance_to_rejected()
        self._order_repo.save(order)

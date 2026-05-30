from sqlalchemy.orm import Session

from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.order_status import OrderStatus


class OrderService:
    def __init__(self, db_session: Session) -> None:
        self._order_repo = OrderRepository(db_session)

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

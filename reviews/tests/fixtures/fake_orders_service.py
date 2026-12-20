from app.clients.models.order import Order
from app.exceptions.not_found_error import NotFoundError
from app.services.models.user import User


class FakeOrdersService:
    """In-memory stand-in for the orders service used in tests.

    By default every order is reported as ``DELIVERED`` so the happy path
    works without per-test setup. Use :meth:`set_order_status` to simulate
    a different state, or ``None`` to simulate an order that does not exist.
    """

    def __init__(self) -> None:
        self.default_status = "DELIVERED"
        self._status_by_order: dict[str, str | None] = {}

    def set_order_status(self, order_id: str, status: str | None) -> None:
        self._status_by_order[order_id] = status

    def get_order(self, user: User, order_id: str) -> Order:
        order_status = self._status_by_order.get(order_id, self.default_status)
        if order_status is None:
            raise NotFoundError(f"Order '{order_id}' not found")
        return Order(id=order_id, buyer_id=user.profile_id, status=order_status)

from app.exceptions.order_not_delivered_error import OrderNotDeliveredError
from app.services.models.user import User
from app.services.protocols.orders_service import OrdersService

_DELIVERED_STATUS = "DELIVERED"


class OrderValidationService:
    """Enforces the business rules an order must satisfy to be reviewable."""

    def __init__(self, orders_service: OrdersService) -> None:
        self._orders_service = orders_service

    def assert_order_is_reviewable(self, user: User, order_id: str) -> None:
        order = self._orders_service.get_order(user, order_id)
        if order.status != _DELIVERED_STATUS:
            raise OrderNotDeliveredError(
                f"Order '{order_id}' must be delivered before it can be reviewed"
            )

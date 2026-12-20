from typing import Protocol

from app.clients.models.order import Order
from app.services.models.user import User


class OrdersService(Protocol):
    def get_order(self, user: User, order_id: str) -> Order: ...

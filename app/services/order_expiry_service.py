from datetime import datetime

from app.clients.products_client import ProductsClient
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.logger.application_logger import application_logger
from app.services.order_service import OrderService


class OrderExpiryService:
    # ====================== INITIALIZE ====================== #

    def __init__(self, order_service: OrderService, products_client: ProductsClient) -> None:
        self._order_service = order_service
        self._products_client = products_client

    # ====================== MANAGING ====================== #

    def expire_pending_orders_before(self, threshold: datetime) -> int:
        expired = self._order_service.list_expired_pending_orders(threshold)
        count = 0
        for order in expired:
            try:
                self._products_client.release_stock_for_order(order.id())
            except ServiceUnavailableError:
                application_logger.emit_error(
                    f"TTL: failed to release stock for order {order.id()}, will retry next tick"
                )
                continue
            self._order_service.cancel_expired_order(order.id())
            count += 1
        return count

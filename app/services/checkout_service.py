from decimal import Decimal

from app.clients.cart_client import CartClient
from app.clients.models.stock_lock_item import StockLockItem
from app.clients.notifications_client import NotificationsClient
from app.clients.payments_client import PaymentsClient
from app.clients.products_client import ProductsClient
from app.repositories.models.order import Order
from app.services.fulfillment_service import FulfillmentService
from app.services.models.order_status import OrderStatus
from app.services.models.user import User
from app.services.order_service import OrderService


class CheckoutService:
    # ====================== INITIALIZE ====================== #

    def __init__(
        self,
        order_service: OrderService,
        fulfillment_service: FulfillmentService,
        cart_client: CartClient,
        products_client: ProductsClient,
        payments_client: PaymentsClient,
        notifications_client: NotificationsClient,
    ) -> None:
        self._order_service = order_service
        self._fulfillment_service = fulfillment_service
        self._cart_client = cart_client
        self._products_client = products_client
        self._payments_client = payments_client
        self._notifications_client = notifications_client

    # ====================== MANAGING ====================== #

    def checkout(
        self,
        buyer: User,
        shipping_address: str,
        success_url: str,
        cancel_url: str,
    ) -> tuple[int, str]:
        order = self._order_service.get_active_pending_order_for_buyer(buyer.profile_id())

        if order is None:
            order = self._create_new_order_for(buyer, shipping_address)

        lock_items = [
            StockLockItem(product_id=int(item.product_id()), quantity=item.quantity())
            for item in order.items()
        ]
        self._products_client.lock_stock_for_order(order.id(), lock_items)

        payment_link = self._payments_client.create_checkout_session(
            order_id=order.id(),
            amount=float(order.total_amount()),
            success_url=success_url,
            cancel_url=cancel_url,
            user=buyer,
        )
        return order.id(), payment_link

    def handle_payment_callback(self, order_id: int, result: str) -> None:
        order = self._order_service.get_order_by_id(order_id)

        if order.status() in (OrderStatus.CONFIRMED, OrderStatus.REJECTED):
            return

        if result == "CONFIRMED":
            seller_ids = {item.seller_id() for item in order.items()}
            self._order_service.confirm_order(order_id)
            for seller_id in seller_ids:
                self._fulfillment_service.create_fulfillment_for_seller(order_id, seller_id)
            self._cart_client.clear_cart_for_buyer(order.buyer_id())
            self._notifications_client.send_order_notification(
                order_id=order_id,
                profile_id=order.buyer_id(),
                tag="CONFIRMED",
            )

        elif result == "REJECTED":
            self._order_service.reject_order(order_id)
            self._products_client.release_stock_for_order(order_id)
            self._notifications_client.send_order_notification(
                order_id=order_id,
                profile_id=order.buyer_id(),
                tag="REJECTED",
            )

    # ====================== PRIVATE ====================== #

    def _create_new_order_for(self, buyer: User, shipping_address: str) -> Order:
        cart_items = self._cart_client.get_cart(buyer)
        total = sum(
            (Decimal(str(item.unit_price())) * item.quantity() for item in cart_items),
            Decimal("0"),
        )
        order = self._order_service.create_pending_order(
            buyer_id=buyer.profile_id(),
            total_amount=total,
            shipping_address=shipping_address,
        )
        for item in cart_items:
            self._order_service.add_item_to_order(
                order_id=order.id(),
                seller_id=item.seller_id(),
                product_id=item.product_id(),
                title=item.title(),
                quantity=item.quantity(),
                unit_price=Decimal(str(item.unit_price())),
            )
        return order

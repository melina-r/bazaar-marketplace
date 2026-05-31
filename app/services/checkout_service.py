from decimal import Decimal

from sqlalchemy.orm import Session

from app.clients.cart_client import CartClient
from app.clients.models.stock_lock_item import StockLockItem
from app.clients.payments_client import PaymentsClient
from app.clients.products_stock_client import ProductsStockClient
from app.exceptions.not_found_error import NotFoundError
from app.repositories.fulfillment_repository import FulfillmentRepository
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.repositories.order_repository import OrderRepository
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_status import OrderStatus
from app.services.models.user import User


class CheckoutService:
    def __init__(
        self,
        db_session: Session,
        cart_client: CartClient,
        products_client: ProductsStockClient,
        payments_client: PaymentsClient,
    ) -> None:
        self._order_repo = OrderRepository(db_session)
        self._fulfillment_repo = FulfillmentRepository(db_session)
        self._cart_client = cart_client
        self._products_client = products_client
        self._payments_client = payments_client

    def checkout(
        self,
        buyer: User,
        shipping_address: str,
        success_url: str,
        cancel_url: str,
    ) -> tuple[int, str]:
        order = self._order_repo.get_active_by_buyer(buyer.profile_id())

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

    def handle_payment_callback(self, order_id: int, result: str, event_id: str) -> None:
        order = self._order_repo.get_by_id(order_id)
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")

        if order.status() in (OrderStatus.CONFIRMED, OrderStatus.REJECTED):
            return

        if result == "CONFIRMED":
            order.advance_to_confirmed()
            for seller_id in {item.seller_id() for item in order.items()}:
                self._fulfillment_repo.save(
                    Fulfillment(
                        id=None,
                        order_id=order_id,
                        seller_id=seller_id,
                        status=FulfillmentStatus.CONFIRMED,
                    )
                )
            self._cart_client.clear_cart_for_buyer(order.buyer_id())

        elif result == "REJECTED":
            order.advance_to_rejected()
            self._products_client.release_stock_for_order(order_id)
            self._order_repo.save(order)

    # ====================== PRIVATE ======================

    def _create_new_order_for(self, buyer: User, shipping_address: str) -> Order:
        cart_items = self._cart_client.get_cart(buyer)
        total = sum(
            (Decimal(str(item.unit_price())) * item.quantity() for item in cart_items),
            Decimal("0"),
        )
        order = self._order_repo.save(
            Order(
                id=None,
                buyer_id=buyer.profile_id(),
                total_amount=total,
                status=OrderStatus.PENDING,
                shipping_address=shipping_address,
            )
        )
        for item in cart_items:
            self._order_repo.save_item(
                OrderItem(
                    id=None,
                    order_id=order.id(),
                    seller_id=item.seller_id(),
                    product_id=item.product_id(),
                    title=item.title(),
                    quantity=item.quantity(),
                    unit_price=Decimal(str(item.unit_price())),
                )
            )
        return order

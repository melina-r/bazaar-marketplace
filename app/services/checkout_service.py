from decimal import Decimal

from sqlalchemy.orm import Session

from app.clients.cart_client import CartClient
from app.clients.models.stock_lock_item import StockLockItem
from app.clients.payments_client import PaymentsClient
from app.clients.products_stock_client import ProductsStockClient
from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.repositories.order_repository import OrderRepository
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
        self._cart_client = cart_client
        self._products_client = products_client
        self._payments_client = payments_client
        self._db = db_session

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

        return self._resume_saga_for(order, buyer, success_url, cancel_url)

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
                status=OrderStatus.INITIATED,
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

    def _resume_saga_for(
        self,
        order: Order,
        buyer: User,
        success_url: str,
        cancel_url: str,
    ) -> tuple[int, str]:
        if order.status() == OrderStatus.INITIATED:
            order.advance_to_stock_lock_pending()

        if order.status() == OrderStatus.STOCK_LOCK_PENDING:
            lock_items = [
                StockLockItem(product_id=int(item.product_id()), quantity=item.quantity())
                for item in order.items()
            ]
            self._products_client.lock_stock_for_order(order.id(), lock_items)
            order.advance_to_stock_locked()

        if order.status() == OrderStatus.STOCK_LOCKED:
            order.advance_to_payment_link_pending()

        self._db.commit()

        payment_link = self._payments_client.create_checkout_session(
            order_id=order.id(),
            amount=float(order.total_amount()),
            success_url=success_url,
            cancel_url=cancel_url,
            user=buyer,
        )

        if order.status() == OrderStatus.PAYMENT_LINK_PENDING:
            order.advance_to_pending()
            self._db.commit()

        return order.id(), payment_link

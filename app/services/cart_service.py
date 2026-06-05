from pymongo.database import Database

from app.exceptions.insufficient_stock_error import InsufficientStockError
from app.exceptions.not_found_error import NotFoundError
from app.repositories.cart_items_repository import CartItemsRepository
from app.repositories.models.cart_item import CartItem
from app.services.models.add_cart_item_data import AddCartItemData
from app.services.models.cart_item_view import CartItemView
from app.services.models.update_cart_item_data import UpdateCartItemData
from app.services.models.user import User
from app.services.protocols.products_service import ProductsService

_ACTIVE_STATUS = "active"


class CartService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, database: Database, products_service: ProductsService) -> None:
        self._cart_items_repository = CartItemsRepository(database)
        self._products_service = products_service

    # ====================== QUERYING ====================== #

    def list_items(self, user: User) -> list[CartItemView]:
        return self._enrich(user, self._cart_items_repository.list_items_by_user(user))

    # ====================== MANAGING ====================== #

    def add_item(self, user: User, item_data: AddCartItemData) -> list[CartItemView]:
        target_quantity = (
            self._existing_quantity(user, item_data.product_id()) + item_data.quantity()
        )
        self._assert_product_available(user, item_data.product_id(), target_quantity)
        return self._enrich(user, self._cart_items_repository.add_item(user, item_data))

    def update_item_quantity(
        self,
        user: User,
        product_id: str,
        item_data: UpdateCartItemData,
    ) -> list[CartItemView]:
        if self._cart_items_repository.find_item(user, product_id) is None:
            raise NotFoundError(
                f"Item with product_id '{product_id}' not found in cart "
                f"for user_profile_id '{user.user_profile_id()}'"
            )

        self._assert_product_available(user, product_id, item_data.quantity())
        return self._enrich(
            user, self._cart_items_repository.update_item_quantity(user, product_id, item_data)
        )

    def remove_item(self, user: User, product_id: str) -> list[CartItemView]:
        return self._enrich(user, self._cart_items_repository.remove_item(user, product_id))

    def clear_cart(self, user: User) -> list[CartItemView]:
        return self._enrich(user, self._cart_items_repository.clear_cart(user))

    def clear_cart_by_profile_id(self, user_profile_id: str) -> None:
        self._cart_items_repository.clear_cart_by_profile_id(user_profile_id)

    # ====================== PRIVATE - QUERYING ====================== #

    def _existing_quantity(self, user: User, product_id: str) -> int:
        item = self._cart_items_repository.find_item(user, product_id)
        return item.quantity if item else 0

    def _assert_product_available(self, user: User, product_id: str, target_quantity: int) -> None:
        product = self._products_service.get_product(user, product_id)

        if product.status != _ACTIVE_STATUS:
            raise NotFoundError(f"Product '{product_id}' not found")

        if target_quantity > product.stock:
            raise InsufficientStockError(
                product_id=product_id,
                requested_quantity=target_quantity,
                available_quantity=product.stock,
            )

    def _enrich(self, user: User, items: list[CartItem]) -> list[CartItemView]:
        if not items:
            return []

        products = self._products_service.get_products(user, [item.product_id for item in items])
        product_by_id = {product.id: product for product in products}

        views: list[CartItemView] = []
        for item in items:
            product = product_by_id.get(item.product_id)
            if product is None:
                continue
            views.append(
                CartItemView(
                    id=item.id,
                    user_profile_id=item.user_profile_id,
                    product_id=item.product_id,
                    seller_id=product.seller_id,
                    quantity=item.quantity,
                    title=product.title,
                    unit_price=product.unit_price,
                    image_uris=product.image_uris,
                    stock=product.stock,
                    status=product.status,
                    line_total=round(product.unit_price * item.quantity, 2),
                    created_at=item.created_at,
                    updated_at=item.updated_at,
                )
            )
        return views

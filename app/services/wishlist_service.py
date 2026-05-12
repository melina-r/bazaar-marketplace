from sqlalchemy.orm import Session

from app.repositories.models.wishlist_item import WishlistItem
from app.repositories.wishlist_repository import WishlistRepository
from app.services.models.add_wishlist_item_data import AddWishlistItemData
from app.services.models.user import User
from app.services.models.wishlist_item_view import WishlistItemView
from app.services.protocols.products_service import ProductsService


class WishlistService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session, products_service: ProductsService) -> None:
        self._wishlist_items_repository = WishlistRepository(db_session)
        self._products_service = products_service

    # ====================== QUERYING ====================== #

    def list_items(self, user: User) -> list[WishlistItem]:
        return self._wishlist_items_repository.list_items_by_user(user)

    def list_items_enriched(self, user: User) -> list[WishlistItemView]:
        items = self._wishlist_items_repository.list_items_by_user(user)
        return self._enrich(user, items)

    # ====================== MANAGING ====================== #

    def add_item(self, user: User, item_data: AddWishlistItemData) -> WishlistItem:
        return self._wishlist_items_repository.create_wishlist_item(user, item_data)

    def remove_item(self, user: User, product_id: str) -> list[WishlistItem]:
        self._wishlist_items_repository.delete_wishlist_item(user, product_id)
        return self.list_items(user)

    # ====================== PRIVATE - HELPERS ====================== #
    def _enrich(self, user: User, items: list[WishlistItem]) -> list[WishlistItemView]:
        if not items:
            return []

        products = self._products_service.get_products(user, [item.product_id for item in items])
        product_by_id = {product.id: product for product in products}

        views: list[WishlistItemView] = []
        for item in items:
            product = product_by_id.get(item.product_id)
            if product is None:
                continue
            views.append(
                WishlistItemView(
                    id=item.id,
                    user_profile_id=item.user_profile_id,
                    product_id=item.product_id,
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

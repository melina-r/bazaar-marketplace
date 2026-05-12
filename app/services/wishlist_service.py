from datetime import datetime
from typing import cast

from sqlalchemy.orm import Session

from app.logger.application_logger import application_logger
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

        try:
            product_ids = [cast(str, item.product_id) for item in items]
            application_logger.emit_debug(
                f"Fetching {len(product_ids)} products for enrichment",
                {"product_ids": product_ids},
            )

            products = self._products_service.get_products(user, product_ids)
            product_by_id = {product.id: product for product in products}

            application_logger.emit_debug(
                f"Successfully fetched and mapped {len(product_by_id)} products",
            )

            views: list[WishlistItemView] = []
            for item in items:
                product_id = cast(str, item.product_id)
                product = product_by_id.get(product_id)
                if product is None:
                    application_logger.emit_debug(
                        f"Product {product_id} not found in enrichment, skipping",
                    )
                    continue

                views.append(
                    WishlistItemView(
                        id=str(cast(int, item.id)),
                        user_id=cast(str, item.user_id),
                        product_id=product_id,
                        quantity=1,
                        title=product.title,
                        unit_price=product.unit_price,
                        image_uris=product.image_uris,
                        stock=product.stock,
                        status=product.status,
                        line_total=round(product.unit_price, 2),
                        created_at=cast(datetime, item.created_at),
                        updated_at=cast(datetime, item.updated_at),
                    )
                )

            application_logger.emit_debug(
                f"Enrichment complete: created {len(views)} views from {len(items)} items",
            )
            return views

        except Exception as exc:
            application_logger.emit_error(
                f"Error during wishlist enrichment: {type(exc).__name__}: {exc}",
                {"error_type": type(exc).__name__, "error_message": str(exc)},
            )
            raise

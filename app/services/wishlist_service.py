from sqlalchemy.orm import Session

from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.wishlist_item import WishlistItem
from app.repositories.wishlist_repository import WishlistRepository
from app.services.models.add_wishlist_item_data import AddWishlistItemData
from app.services.models.user import User


class WishlistService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._wishlist_items_repository = WishlistRepository(db_session)

    # ====================== QUERYING ====================== #

    def list_items(self, user: User) -> list[WishlistItem]:
        return self._wishlist_items_repository.list_items_by_user(user)

    # ====================== MANAGING ====================== #

    def add_item(self, user: User, item_data: AddWishlistItemData) -> WishlistItem:
        return self._wishlist_items_repository.create_wishlist_item(user, item_data)

    def remove_item(self, user: User, product_id: str) -> list[WishlistItem]:
        self._wishlist_items_repository.delete_wishlist_item(user, product_id)
        return self.list_items(user)

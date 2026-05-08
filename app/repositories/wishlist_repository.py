from datetime import datetime

from sqlalchemy.orm import Session

from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.wishlist_item import WishlistItem
from app.services.models.add_wishlist_item_data import AddWishlistItemData
from app.services.models.user import User


class WishlistRepository:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    # ====================== MANAGING ====================== #

    def create_wishlist_item(
        self,
        user: User,
        wishlist_item_data: AddWishlistItemData,
    ) -> WishlistItem:
        existing_wishlist_item: WishlistItem | None = (
            self._db_session.query(WishlistItem)
            .filter(
                WishlistItem.user_id == user.user_id(),
                WishlistItem.product_id == wishlist_item_data.product_id(),
            )
            .first()
        )

        if existing_wishlist_item is not None:
            return existing_wishlist_item

        created_at = datetime.now()

        wishlist_item = WishlistItem(
            user_id=user.user_id(),
            product_id=wishlist_item_data.product_id(),
            created_at=created_at,
            updated_at=created_at,
        )

        self._db_session.add(wishlist_item)
        self._db_session.commit()
        self._db_session.refresh(wishlist_item)

        return wishlist_item

    def delete_wishlist_item(self, user: User, product_id: str) -> None:
        wishlist_item = (
            self._db_session.query(WishlistItem)
            .filter(
                WishlistItem.user_id == user.user_id(),
                WishlistItem.product_id == product_id,
            )
            .first()
        )

        if wishlist_item is None:
            raise NotFoundError(f"Wishlist item for product '{product_id}' not found")

        self._db_session.delete(wishlist_item)
        self._db_session.commit()

    # ====================== QUERYING ====================== #

    def list_items_by_user(self, user: User) -> list[WishlistItem]:
        return (
            self._db_session.query(WishlistItem)
            .filter(WishlistItem.user_id == user.user_id())
            .all()
        )

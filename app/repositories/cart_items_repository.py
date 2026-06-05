from collections.abc import Mapping
from typing import Any

from pymongo import ReturnDocument
from pymongo.database import Database

from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.cart_item import CartItem
from app.services.models.add_cart_item_data import AddCartItemData
from app.services.models.update_cart_item_data import UpdateCartItemData
from app.services.models.user import User

# Mongo aggregation system variable: evaluates to the server clock at update time.
_SERVER_NOW = "$$NOW"


class CartItemsRepository:
    COLLECTION_NAME = "cart_items"

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, database: Database) -> None:
        self._collection = database[self.COLLECTION_NAME]

    # ====================== QUERYING ====================== #

    def list_items_by_user(self, user: User) -> list[CartItem]:
        cursor = self._collection.find({"user_profile_id": user.user_profile_id()})
        return [CartItem.from_document(document) for document in cursor]

    def find_item(self, user: User, product_id: str) -> CartItem | None:
        document = self._collection.find_one(
            {"user_profile_id": user.user_profile_id(), "product_id": product_id}
        )
        return CartItem.from_document(document) if document else None

    # ====================== MANAGING ====================== #

    def add_item(self, user: User, item_data: AddCartItemData) -> list[CartItem]:
        self._upsert_with_timestamps(
            {"user_profile_id": user.user_profile_id(), "product_id": item_data.product_id()},
            {
                "user_profile_id": user.user_profile_id(),
                "product_id": item_data.product_id(),
                "quantity": {
                    "$add": [{"$ifNull": ["$quantity", 0]}, item_data.quantity()],
                },
            },
        )
        return self.list_items_by_user(user)

    def update_item_quantity(
        self,
        user: User,
        product_id: str,
        item_data: UpdateCartItemData,
    ) -> list[CartItem]:
        updated = self._update_with_timestamp(
            {"user_profile_id": user.user_profile_id(), "product_id": product_id},
            {"quantity": item_data.quantity()},
        )
        if updated is None:
            raise NotFoundError(
                f"Item with product_id '{product_id}' not found in cart "
                f"for user_profile_id '{user.user_profile_id()}'"
            )
        return self.list_items_by_user(user)

    def remove_item(self, user: User, product_id: str) -> list[CartItem]:
        result = self._collection.delete_one(
            {"user_profile_id": user.user_profile_id(), "product_id": product_id},
        )
        if result.deleted_count == 0:
            raise NotFoundError(
                f"Item with product_id '{product_id}' not found in cart "
                f"for user_profile_id '{user.user_profile_id()}'"
            )
        return self.list_items_by_user(user)

    def clear_cart(self, user: User) -> list[CartItem]:
        self._collection.delete_many({"user_profile_id": user.user_profile_id()})
        return []

    def clear_cart_by_profile_id(self, user_profile_id: str) -> None:
        self._collection.delete_many({"user_profile_id": user_profile_id})

    # ====================== PRIVATE - WRITES ====================== #

    def _upsert_with_timestamps(
        self,
        filter_: Mapping[str, Any],
        set_fields: Mapping[str, Any],
    ) -> Mapping[str, Any] | None:
        result: Mapping[str, Any] | None = self._collection.find_one_and_update(
            filter_,
            [
                {
                    "$set": {
                        **set_fields,
                        "created_at": {"$ifNull": ["$created_at", _SERVER_NOW]},
                        "updated_at": _SERVER_NOW,
                    }
                }
            ],
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
        return result

    def _update_with_timestamp(
        self,
        filter_: Mapping[str, Any],
        set_fields: Mapping[str, Any],
    ) -> Mapping[str, Any] | None:
        result: Mapping[str, Any] | None = self._collection.find_one_and_update(
            filter_,
            [{"$set": {**set_fields, "updated_at": _SERVER_NOW}}],
            return_document=ReturnDocument.AFTER,
        )
        return result

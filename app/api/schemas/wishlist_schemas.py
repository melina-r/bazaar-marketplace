from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.repositories.models.wishlist_item import WishlistItem


class _CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class AddWishlistItemRequestSchema(_CamelModel):
    product_id: str = Field(..., min_length=1)


class WishlistItemResponseSchema(_CamelModel):
    id: int
    user_id: str
    product_id: str
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_wishlist(cls, wishlist_item: WishlistItem) -> "WishlistItemResponseSchema":
        return WishlistItemResponseSchema(
            id=int(wishlist_item.id),
            user_id=wishlist_item.user_id.__str__(),
            product_id=wishlist_item.product_id.__str__(),
            created_at=wishlist_item.created_at.isoformat(),
            updated_at=wishlist_item.updated_at.isoformat(),
        )


class WishlistItemsResponseSchema(_CamelModel):
    data: list[WishlistItemResponseSchema]

    @classmethod
    def from_wishlist_items(cls, items: list[WishlistItem]) -> "WishlistItemsResponseSchema":
        return cls(data=[WishlistItemResponseSchema.from_wishlist(item) for item in items])

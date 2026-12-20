from datetime import datetime
from typing import cast

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.repositories.models.wishlist_item import WishlistItem
from app.services.models.wishlist_item_view import WishlistItemView


class _CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class AddWishlistItemRequestSchema(_CamelModel):
    product_id: str = Field(..., min_length=1)


# Response para GET /wishlists/me (items básicos de la BD)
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
            created_at=cast(datetime, wishlist_item.created_at),
            updated_at=cast(datetime, wishlist_item.updated_at),
        )


# Response para GET /wishlists/me/items (items enriquecidos con datos de productos)
class WishlistItemEnrichedResponseSchema(_CamelModel):
    id: str
    product_id: str
    title: str
    unit_price: float
    image_uris: list[str]
    stock: int
    status: str

    @classmethod
    def from_wishlist_item_view(
        cls, item_view: WishlistItemView
    ) -> "WishlistItemEnrichedResponseSchema":
        return cls(
            id=item_view.id,
            product_id=item_view.product_id,
            title=item_view.title,
            unit_price=item_view.unit_price,
            image_uris=item_view.image_uris,
            stock=item_view.stock,
            status=item_view.status,
        )


class WishlistItemsResponseSchema(_CamelModel):
    data: list[WishlistItemResponseSchema]

    @classmethod
    def from_wishlist_items(cls, items: list[WishlistItem]) -> "WishlistItemsResponseSchema":
        return cls(data=[WishlistItemResponseSchema.from_wishlist(item) for item in items])


class WishlistItemsEnrichedResponseSchema(_CamelModel):
    data: list[WishlistItemEnrichedResponseSchema]

    @classmethod
    def from_wishlist_item_views(
        cls, items: list[WishlistItemView]
    ) -> "WishlistItemsEnrichedResponseSchema":
        return cls(
            data=[
                WishlistItemEnrichedResponseSchema.from_wishlist_item_view(item) for item in items
            ]
        )

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.services.models.cart_item_view import CartItemView


class _CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class AddCartItemRequestSchema(_CamelModel):
    product_id: str
    quantity: int = Field(default=1, ge=1)


class UpdateCartItemRequestSchema(_CamelModel):
    quantity: int = Field(ge=1)


class CartItemResponseSchema(_CamelModel):
    id: str
    user_profile_id: str
    product_id: str
    seller_id: str
    quantity: int
    title: str
    unit_price: float
    image_uris: list[str]
    stock: int
    status: str
    line_total: float
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_view(cls, view: CartItemView) -> "CartItemResponseSchema":
        return cls(
            id=view.id,
            user_profile_id=view.user_profile_id,
            product_id=view.product_id,
            seller_id=view.seller_id,
            quantity=view.quantity,
            title=view.title,
            unit_price=view.unit_price,
            image_uris=view.image_uris,
            stock=view.stock,
            status=view.status,
            line_total=view.line_total,
            created_at=view.created_at,
            updated_at=view.updated_at,
        )


class CartItemsResponseSchema(_CamelModel):
    data: list[CartItemResponseSchema]
    total: float

    @classmethod
    def from_views(cls, views: list[CartItemView]) -> "CartItemsResponseSchema":
        return cls(
            data=[CartItemResponseSchema.from_view(view) for view in views],
            total=round(sum(view.line_total for view in views), 2),
        )

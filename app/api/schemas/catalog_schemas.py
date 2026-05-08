from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    field_serializer,
)
from pydantic.alias_generators import to_camel

from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.repositories.models.product import Product


class CatalogItemResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    category: str
    title: str
    unit_price: float
    image_uri: str
    created_at: datetime

    @field_serializer("unit_price")
    def round_price(self, price: float) -> float:
        return round(price, 2)

    @classmethod
    def from_product(cls, product: Product) -> "CatalogItemResponseSchema":
        images = product.image_uris()
        return cls(
            id=product.id(),
            category=product.category(),
            title=product.title(),
            unit_price=product.unit_price(),
            image_uri=images[0],
            created_at=product.created_at(),
        )


class CatalogResponseSchema(BaseModel):
    data: list[CatalogItemResponseSchema]
    pagination: PaginationResponseSchema

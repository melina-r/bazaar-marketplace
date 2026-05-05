from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    StrictFloat,
    StrictInt,
    field_serializer,
)
from pydantic.alias_generators import to_camel

from app.repositories.models.product import Product
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus


class CreateProductRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    image_uris: list[HttpUrl] = Field(default_factory=list, min_length=1, max_length=5)
    unit_price: StrictFloat = Field(..., ge=0.01)
    initial_stock: StrictInt = Field(..., gt=0)
    status: ProductStatus = Field(default=ProductStatus.ACTIVE)


class UpdateProductRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    image_uris: list[HttpUrl] = Field(default_factory=list, min_length=1, max_length=5)
    unit_price: StrictFloat = Field(..., ge=0.01)
    stock: StrictInt = Field(..., ge=0)
    status: ProductStatus = Field()


class ProductResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    seller_id: str
    category: str
    title: str
    description: str
    image_uris: list[str]
    unit_price: float
    stock: int
    status: str
    created_at: datetime
    updated_at: datetime

    @field_serializer("unit_price")
    def round_price(self, price: float) -> float:
        return round(price, 2)

    @classmethod
    def from_product(cls, product: Product) -> "ProductResponseSchema":
        return cls(
            id=product.id(),
            seller_id=product.seller_id(),
            category=product.category(),
            title=product.title(),
            description=product.description(),
            image_uris=product.image_uris(),
            unit_price=product.unit_price(),
            stock=product.stock(),
            status=product.status(),
            created_at=product.created_at(),
            updated_at=product.updated_at(),
        )


class SingleProductResponseSchema(BaseModel):
    data: ProductResponseSchema


class MultipleProductsResponseSchema(BaseModel):
    data: list[ProductResponseSchema]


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


class PaginationResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    page: int
    page_size: int
    total: int
    total_pages: int
    has_more: bool


class CatalogResponseSchema(BaseModel):
    data: list[CatalogItemResponseSchema]
    pagination: PaginationResponseSchema

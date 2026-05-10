from datetime import datetime

from fastapi import UploadFile
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    field_serializer,
    field_validator,
)
from pydantic.alias_generators import to_camel

from app.repositories.models.product import Product
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus


class CreateProductRequestSchema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        arbitrary_types_allowed=True,
    )

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    unit_price: float = Field(..., ge=0.01)
    initial_stock: int = Field(..., gt=0)
    status: ProductStatus = Field(default=ProductStatus.ACTIVE)
    images: list[UploadFile] = Field(..., min_length=1, max_length=5)

    @field_validator("unit_price", "initial_stock", mode="before")
    @classmethod
    def _reject_bool(cls, value: object) -> object:
        if isinstance(value, bool):
            raise ValueError("must be a number, not a boolean")
        return value


class CreateProductJsonSchema(BaseModel):
    """Cuerpo JSON para crear producto (p. ej. Newman / gateway) sin subir archivos."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
    )

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    unit_price: float = Field(..., ge=0.01)
    initial_stock: int = Field(..., gt=0)
    status: ProductStatus = Field(default=ProductStatus.ACTIVE)
    image_uris: list[HttpUrl] = Field(..., min_length=1, max_length=5)

    @field_validator("unit_price", "initial_stock", mode="before")
    @classmethod
    def _reject_bool(cls, value: object) -> object:
        if isinstance(value, bool):
            raise ValueError("must be a number, not a boolean")
        return value


class UpdateProductJsonSchema(BaseModel):
    """Cuerpo JSON para actualizar producto con URIs ya resueltas."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
    )

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    unit_price: float = Field(..., ge=0.01)
    stock: int = Field(..., ge=0)
    status: ProductStatus = Field()
    image_uris: list[HttpUrl] = Field(..., min_length=1, max_length=5)

    @field_validator("unit_price", "stock", mode="before")
    @classmethod
    def _reject_bool(cls, value: object) -> object:
        if isinstance(value, bool):
            raise ValueError("must be a number, not a boolean")
        return value


class UpdateProductRequestSchema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        arbitrary_types_allowed=True,
    )

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    existing_image_uris: list[HttpUrl] = Field(default_factory=list, max_length=5)
    image_order: list[str] = Field(default_factory=list, max_length=5)
    unit_price: float = Field(..., ge=0.01)
    stock: int = Field(..., ge=0)
    status: ProductStatus = Field()
    images: list[UploadFile] = Field(default_factory=list, max_length=5)

    @field_validator("unit_price", "stock", mode="before")
    @classmethod
    def _reject_bool(cls, value: object) -> object:
        if isinstance(value, bool):
            raise ValueError("must be a number, not a boolean")
        return value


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

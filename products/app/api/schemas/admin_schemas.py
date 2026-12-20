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

from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.repositories.models.product import Product
from app.repositories.models.product_status_history_record import ProductStatusHistoryRecord
from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus


class AdminUpdateProductRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    category: ProductCategory = Field()
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., max_length=1000)
    image_uris: list[HttpUrl] = Field(default_factory=list, min_length=1, max_length=5)
    unit_price: StrictFloat = Field(..., ge=0.01)
    stock: StrictInt = Field(..., ge=0)
    status: ProductStatus = Field()
    admin_status: ProductAdminStatus = Field()


class AdminProductResponseSchema(BaseModel):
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
    admin_status: str
    created_at: datetime
    updated_at: datetime

    @field_serializer("unit_price")
    def round_price(self, price: float) -> float:
        return round(price, 2)

    @classmethod
    def from_product(cls, product: Product) -> "AdminProductResponseSchema":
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
            admin_status=product.admin_status(),
            created_at=product.created_at(),
            updated_at=product.updated_at(),
        )


class SingleAdminProductResponseSchema(BaseModel):
    data: AdminProductResponseSchema


class MultipleAdminProductsResponseSchema(BaseModel):
    data: list[AdminProductResponseSchema]
    pagination: PaginationResponseSchema


class ProductStatusHistoryRecordSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    changed_by: str
    field_name: str
    old_status: str
    new_status: str
    changed_at: datetime

    @classmethod
    def from_status_history_record(
        cls, record: "ProductStatusHistoryRecord"
    ) -> "ProductStatusHistoryRecordSchema":
        return cls(
            changed_by=record.changed_by(),
            field_name=record.field_name(),
            old_status=record.old_status(),
            new_status=record.new_status(),
            changed_at=record.created_at(),
        )


class ProductStatusHistoryResponseSchema(BaseModel):
    data: list[ProductStatusHistoryRecordSchema]

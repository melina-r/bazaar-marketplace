from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_display_status import OrderDisplayStatus


class OrderItemResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    seller_id: str
    product_id: str
    title: str
    quantity: int
    unit_price: Decimal

    @classmethod
    def from_model(cls, item: OrderItem) -> "OrderItemResponseSchema":
        return cls(
            id=item.id(),
            seller_id=item.seller_id(),
            product_id=item.product_id(),
            title=item.title(),
            quantity=item.quantity(),
            unit_price=item.unit_price(),
        )


class FulfillmentResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    seller_id: str
    status: FulfillmentStatus
    tracking_code: str | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, f: Fulfillment) -> "FulfillmentResponseSchema":
        return cls(
            id=f.id(),
            seller_id=f.seller_id(),
            status=f.status(),
            tracking_code=f.tracking_code(),
            created_at=f.created_at(),
            updated_at=f.updated_at(),
        )


class OrderSummaryResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    buyer_id: str
    total_amount: Decimal
    status: OrderDisplayStatus
    created_at: datetime

    @classmethod
    def from_model(cls, order: Order) -> "OrderSummaryResponseSchema":
        return cls(
            id=order.id(),
            buyer_id=order.buyer_id(),
            total_amount=order.total_amount(),
            status=order.display_status(),
            created_at=order.created_at(),
        )


class OrderDetailResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    buyer_id: str
    total_amount: Decimal
    status: OrderDisplayStatus
    shipping_address: str
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemResponseSchema]
    fulfillments: list[FulfillmentResponseSchema]

    @classmethod
    def from_model(cls, order: Order) -> "OrderDetailResponseSchema":
        return cls(
            id=order.id(),
            buyer_id=order.buyer_id(),
            total_amount=order.total_amount(),
            status=order.display_status(),
            shipping_address=order.shipping_address(),
            created_at=order.created_at(),
            updated_at=order.updated_at(),
            items=[OrderItemResponseSchema.from_model(i) for i in order.items()],
            fulfillments=[FulfillmentResponseSchema.from_model(f) for f in order.fulfillments()],
        )


class OrdersListResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    data: list[OrderSummaryResponseSchema]
    pagination: PaginationResponseSchema

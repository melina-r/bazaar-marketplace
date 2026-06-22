from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.api.schemas.order_schemas import OrderItemResponseSchema
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.clients.models.user_profile import UserProfile
from app.repositories.models.fulfillment import Fulfillment
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.history_event import HistoryEvent


class FulfillmentDetailResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    order_id: int
    seller_id: str
    status: FulfillmentStatus
    tracking_code: str | None
    shipping_address: str
    buyer_name: str
    total_amount: Decimal
    items: list[OrderItemResponseSchema]
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(
        cls, fulfillment: Fulfillment, user_profile: UserProfile
    ) -> "FulfillmentDetailResponseSchema":
        order = fulfillment.order()
        items = [i for i in order.items() if i.seller_id() == fulfillment.seller_id()]
        total_amount = sum((i.unit_price() * i.quantity() for i in items), Decimal("0"))
        return cls(
            id=fulfillment.id(),
            order_id=fulfillment.order_id(),
            seller_id=fulfillment.seller_id(),
            status=fulfillment.status(),
            tracking_code=fulfillment.tracking_code(),
            shipping_address=order.shipping_address(),
            buyer_name=user_profile.full_name(),
            total_amount=total_amount,
            items=[OrderItemResponseSchema.from_model(i) for i in items],
            created_at=fulfillment.created_at(),
            updated_at=fulfillment.updated_at(),
        )


class SaleSummaryResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    order_id: int
    buyer_id: str
    status: FulfillmentStatus
    tracking_code: str | None
    shipping_address: str
    total_amount: Decimal
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, fulfillment: Fulfillment) -> "SaleSummaryResponseSchema":
        order = fulfillment.order()
        items = [i for i in order.items() if i.seller_id() == fulfillment.seller_id()]
        total_amount = sum((i.unit_price() * i.quantity() for i in items), Decimal("0"))
        return cls(
            id=fulfillment.id(),
            order_id=fulfillment.order_id(),
            buyer_id=order.buyer_id(),
            status=fulfillment.status(),
            tracking_code=fulfillment.tracking_code(),
            shipping_address=order.shipping_address(),
            total_amount=total_amount,
            created_at=fulfillment.created_at(),
            updated_at=fulfillment.updated_at(),
        )


class SalesListResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    data: list[SaleSummaryResponseSchema]
    pagination: PaginationResponseSchema


class SellerTransactionsCountResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    seller_id: str
    transactions_count: int


class SingleSellerTransactionsCountResponseSchema(BaseModel):
    data: SellerTransactionsCountResponseSchema


class ShipFulfillmentRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    tracking_code: str | None = None


class OrderHistoryEventResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    level: str
    from_status: str | None
    to_status: str
    actor_type: str
    actor_id: str | None
    created_at: datetime

    @classmethod
    def from_event(cls, event: HistoryEvent) -> "OrderHistoryEventResponseSchema":
        return cls(
            level=event.level,
            from_status=event.from_status,
            to_status=event.to_status,
            actor_type=event.actor_type,
            actor_id=event.actor_id,
            created_at=event.created_at,
        )


class OrderHistoryResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    events: list[OrderHistoryEventResponseSchema]

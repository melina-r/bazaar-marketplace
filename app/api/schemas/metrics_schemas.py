from decimal import Decimal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.services.models.order_metrics_result import OrderMetricsResult
from app.services.models.product_sales_entry import ProductSalesEntry


class OrderMetricsResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    total_orders_overall: int
    orders_by_status: dict[str, int]
    orders_by_interval: dict[str, int]
    amount_transacted_by_interval: dict[str, Decimal]

    @classmethod
    def from_model(cls, metrics: OrderMetricsResult) -> "OrderMetricsResponseSchema":
        return cls(
            total_orders_overall=metrics.total_orders_overall(),
            orders_by_status=metrics.orders_by_status(),
            orders_by_interval=metrics.orders_by_interval(),
            amount_transacted_by_interval=metrics.amount_transacted_by_interval(),
        )


class ProductSalesEntrySchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    product_id: str
    title: str
    units_sold: int

    @classmethod
    def from_model(cls, entry: ProductSalesEntry) -> "ProductSalesEntrySchema":
        return cls(
            product_id=entry.product_id(),
            title=entry.title(),
            units_sold=entry.units_sold(),
        )


class TopSellingProductsResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    data: list[ProductSalesEntrySchema]
    pagination: PaginationResponseSchema

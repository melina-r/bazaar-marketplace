from decimal import Decimal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.services.models.order_metrics_result import OrderMetricsResult


class UserMetricsResponseSchema(BaseModel):
    total_users_overall: int
    total_users_by_interval: dict[str, int]


class OrderMetricsResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    total_orders_overall: int
    orders_by_status: dict[str, int]
    orders_by_interval: dict[str, int]
    total_amount_transacted: Decimal

    @classmethod
    def from_model(cls, metrics: OrderMetricsResult) -> "OrderMetricsResponseSchema":
        return cls(
            total_orders_overall=metrics.total_orders_overall(),
            orders_by_status=metrics.orders_by_status(),
            orders_by_interval=metrics.orders_by_interval(),
            total_amount_transacted=metrics.total_amount_transacted(),
        )

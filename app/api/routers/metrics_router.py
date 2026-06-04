from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.metrics_schemas import OrderMetricsResponseSchema
from app.services.models.metrics_interval import MetricsInterval
from app.services.order_service import OrderService

router = APIRouter(tags=["Metrics"])


@router.get(
    "/metrics/orders",
    status_code=status.HTTP_200_OK,
    summary="Get order metrics (Admin only)",
    response_description="Order metrics: total, distribution by status and evolution by interval.",
)
def get_order_metrics(
    db_session: DBSessionDependency,
    user: UserDependency,
    start_date: Annotated[datetime, Query(alias="startDate")],
    end_date: Annotated[datetime, Query(alias="endDate")],
    interval: Annotated[MetricsInterval, Query()],
) -> OrderMetricsResponseSchema:
    metrics = OrderService(db_session).get_order_metrics(
        user=user,
        start_date=start_date,
        end_date=end_date,
        interval=interval,
    )
    return OrderMetricsResponseSchema.from_model(metrics)

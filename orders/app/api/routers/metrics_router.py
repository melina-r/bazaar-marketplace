from datetime import datetime
from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.metrics_schemas import (
    OrderMetricsResponseSchema,
    ProductSalesEntrySchema,
    TopSellingProductsResponseSchema,
)
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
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


@router.get(
    "/metrics/top-products",
    status_code=status.HTTP_200_OK,
    summary="Get top selling products by quantity (Admin only)",
    response_description="Paginated ranking of products by units sold in a date range.",
)
def get_top_selling_products(
    db_session: DBSessionDependency,
    user: UserDependency,
    start_date: Annotated[datetime, Query(alias="startDate")],
    end_date: Annotated[datetime, Query(alias="endDate")],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
) -> TopSellingProductsResponseSchema:
    ranking, total = OrderService(db_session).get_top_selling_products(
        user=user,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )
    total_pages = ceil(total / page_size) if total > 0 else 0
    return TopSellingProductsResponseSchema(
        data=[ProductSalesEntrySchema.from_model(entry) for entry in ranking],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )

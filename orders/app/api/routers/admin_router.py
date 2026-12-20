from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.notifications_client import NotificationsClientDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.fulfillment_schemas import (
    OrderHistoryEventResponseSchema,
    OrderHistoryResponseSchema,
)
from app.api.schemas.order_schemas import (
    OrderDetailResponseSchema,
    OrdersListResponseSchema,
    OrderSummaryResponseSchema,
    PaginationResponseSchema,
)
from app.services.fulfillment_service import FulfillmentService
from app.services.models.order_status import OrderStatus
from app.services.order_service import OrderService

router = APIRouter(tags=["Admin"])


@router.get(
    "/admin/orders",
    status_code=status.HTTP_200_OK,
    summary="Lista todas las órdenes del sistema (admin)",
)
def admin_list_orders(
    db_session: DBSessionDependency,
    user: UserDependency,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
    order_status: Annotated[OrderStatus | None, Query(alias="status")] = None,
    order_id: Annotated[str | None, Query(alias="orderId")] = None,
) -> OrdersListResponseSchema:
    orders, total = OrderService(db_session).admin_list_orders(
        user=user,
        status=order_status,
        page=page,
        page_size=page_size,
        order_id=order_id,
    )
    total_pages = ceil(total / page_size) if total > 0 else 0
    return OrdersListResponseSchema(
        data=[OrderSummaryResponseSchema.from_model(order) for order in orders],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


@router.get(
    "/admin/orders/{order_id}",
    status_code=status.HTTP_200_OK,
    summary="Detalle de una orden por ID (admin)",
)
def admin_get_order_by_id(
    db_session: DBSessionDependency,
    user: UserDependency,
    order_id: int,
) -> OrderDetailResponseSchema:
    order = OrderService(db_session).admin_get_order(user=user, order_id=order_id)
    return OrderDetailResponseSchema.from_model(order)


@router.get(
    "/admin/orders/{order_id}/history",
    status_code=status.HTTP_200_OK,
    summary="Historial de transiciones de una orden (admin)",
)
def admin_get_order_history(
    db_session: DBSessionDependency,
    user: UserDependency,
    notifications_client: NotificationsClientDependency,
    order_id: int,
) -> OrderHistoryResponseSchema:
    events = FulfillmentService(db_session, notifications_client).admin_get_order_history(
        user=user,
        order_id=order_id,
    )
    return OrderHistoryResponseSchema(
        events=[OrderHistoryEventResponseSchema.from_event(event) for event in events]
    )

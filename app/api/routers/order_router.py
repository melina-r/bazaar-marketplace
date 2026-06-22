from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query
from fastapi import status as http_status

from app.api.dependencies.checkout_service import CheckoutServiceDependency
from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.notifications_client import NotificationsClientDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.checkout_schemas import (
    CheckoutRequestSchema,
    CheckoutResponseSchema,
    RequestPaymentLinkRequestSchema,
)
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

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post(
    "/checkout",
    status_code=http_status.HTTP_200_OK,
    summary="Iniciar checkout (comprador)",
)
def create_checkout(
    body: CheckoutRequestSchema,
    checkout_service: CheckoutServiceDependency,
    user: UserDependency,
) -> CheckoutResponseSchema:
    order_id, payment_link = checkout_service.checkout(
        buyer=user,
        shipping_address=body.shipping_address,
        success_url=body.success_url,
        cancel_url=body.cancel_url,
    )
    return CheckoutResponseSchema(order_id=order_id, payment_link=payment_link)


@router.post(
    "/{order_id}/checkout",
    status_code=http_status.HTTP_200_OK,
    summary="Reintenta el pago de una orden pendiente (comprador)",
)
def request_payment_for_order(
    checkout_service: CheckoutServiceDependency,
    user: UserDependency,
    order_id: int,
    body: RequestPaymentLinkRequestSchema,
) -> CheckoutResponseSchema:
    payment_link = checkout_service.request_payment_link_for_order(
        user, order_id, body.success_url, body.cancel_url
    )
    return CheckoutResponseSchema(order_id=order_id, payment_link=payment_link)


@router.get(
    "/me",
    status_code=http_status.HTTP_200_OK,
    summary="Lista mis órdenes (comprador)",
)
def list_my_orders(
    db_session: DBSessionDependency,
    user: UserDependency,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
    status: OrderStatus | None = None,
) -> OrdersListResponseSchema:
    orders, total = OrderService(db_session).list_my_orders(
        buyer_id=user.profile_id(),
        status=status,
        page=page,
        page_size=page_size,
    )
    total_pages = ceil(total / page_size) if total > 0 else 0
    return OrdersListResponseSchema(
        data=[OrderSummaryResponseSchema.from_model(o) for o in orders],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


@router.get(
    "/{order_id}",
    status_code=http_status.HTTP_200_OK,
    summary="Detalle de una orden (comprador)",
)
def get_order_by_id(
    db_session: DBSessionDependency,
    user: UserDependency,
    order_id: int,
) -> OrderDetailResponseSchema:
    order = OrderService(db_session).get_my_order(
        order_id=order_id,
        buyer_id=user.profile_id(),
    )
    return OrderDetailResponseSchema.from_model(order)


@router.get(
    "/{order_id}/history",
    status_code=http_status.HTTP_200_OK,
    summary="Historial de estados de una orden (comprador)",
)
def get_order_history(
    db_session: DBSessionDependency,
    user: UserDependency,
    notifications_client: NotificationsClientDependency,
    order_id: int,
) -> OrderHistoryResponseSchema:
    events = FulfillmentService(db_session, notifications_client).get_order_history(
        order_id=order_id,
        buyer=user,
    )
    return OrderHistoryResponseSchema(
        events=[OrderHistoryEventResponseSchema.from_event(e) for e in events]
    )

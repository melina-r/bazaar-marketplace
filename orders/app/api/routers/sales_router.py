from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query
from fastapi import status as http_status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.notifications_client import NotificationsClientDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.fulfillment_schemas import (
    SalesListResponseSchema,
    SaleSummaryResponseSchema,
    SellerTransactionsCountResponseSchema,
    SingleSellerTransactionsCountResponseSchema,
)
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.services.fulfillment_service import FulfillmentService
from app.services.models.fulfillment_status import FulfillmentStatus

router = APIRouter(prefix="/sales", tags=["sales"])


@router.get(
    "/me",
    status_code=http_status.HTTP_200_OK,
    summary="Lista mis ventas (vendedor)",
)
def list_my_sales(
    db_session: DBSessionDependency,
    user: UserDependency,
    notifications_client: NotificationsClientDependency,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
    status: FulfillmentStatus | None = None,
) -> SalesListResponseSchema:
    fulfillments, total = FulfillmentService(db_session, notifications_client).list_my_sales(
        seller_id=user.profile_id(),
        status=status,
        page=page,
        page_size=page_size,
    )
    total_pages = ceil(total / page_size) if total > 0 else 0
    return SalesListResponseSchema(
        data=[SaleSummaryResponseSchema.from_model(f) for f in fulfillments],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


@router.get(
    "/{seller_id}/transactions-count",
    status_code=http_status.HTTP_200_OK,
    summary="Cantidad de transacciones reales de un vendedor (público)",
)
def get_seller_transactions_count(
    db_session: DBSessionDependency,
    notifications_client: NotificationsClientDependency,
    seller_id: str,
) -> SingleSellerTransactionsCountResponseSchema:
    count = FulfillmentService(db_session, notifications_client).count_transactions_by_seller(
        seller_id
    )
    return SingleSellerTransactionsCountResponseSchema(
        data=SellerTransactionsCountResponseSchema(
            seller_id=seller_id,
            transactions_count=count,
        )
    )

from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.api.schemas.seller_review_schemas import (
    CreateSellerReviewRequestSchema,
    ListSellerReviewsResponseSchema,
    SellerReviewRatingResponseSchema,
    SellerReviewRatingSchema,
    SellerReviewResponseSchema,
    SingleSellerReviewResponseSchema,
)
from app.services.models.create_seller_review_data import CreateSellerReviewData
from app.services.seller_review_service import SellerReviewService

router = APIRouter(tags=["Seller Review"])


@router.post(
    "/seller-reviews",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new seller review",
    description=(
        "Creates a seller review for a given order. Only one review is allowed per (order, buyer)."
    ),
)
def create_seller_review(
    db_session: DBSessionDependency,
    user: UserDependency,
    payload: CreateSellerReviewRequestSchema,
) -> SingleSellerReviewResponseSchema:
    # TODO: validar contra el servicio de órdenes que la orden esté en estado "entregada"
    # antes de permitir la calificación (CA1 / CA3 de "Calificar producto y vendedor").
    seller_review = SellerReviewService(db_session).create_seller_review(
        user,
        CreateSellerReviewData(
            order_id=payload.order_id,
            seller_id=payload.seller_id,
            score=payload.score,
            comment=payload.comment,
        ),
    )
    return SingleSellerReviewResponseSchema(
        data=SellerReviewResponseSchema.model_validate(seller_review)
    )


@router.get(
    "/seller-reviews/{seller_id}",
    status_code=status.HTTP_200_OK,
    summary="List reviews for a seller",
    description=(
        "Returns reviews for the given seller, ordered by creation date (newest first). "
        "Use `page` and `pageSize` query parameters to paginate."
    ),
)
def list_seller_reviews(
    db_session: DBSessionDependency,
    seller_id: str,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
) -> ListSellerReviewsResponseSchema:
    seller_reviews, total = SellerReviewService(db_session).list_seller_reviews_by_seller_id(
        seller_id=seller_id,
        page=page,
        page_size=page_size,
    )

    total_pages = ceil(total / page_size) if total > 0 else 0
    return ListSellerReviewsResponseSchema(
        data=[SellerReviewResponseSchema.model_validate(sr) for sr in seller_reviews],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


@router.get(
    "/seller-reviews/{seller_id}/rating",
    status_code=status.HTTP_200_OK,
    summary="Get rating for a seller",
    description=(
        "Returns the average score and total number of reviews for the given seller. "
        "Returns zeros when the seller has no reviews."
    ),
)
def get_seller_review_rating(
    db_session: DBSessionDependency,
    seller_id: str,
) -> SellerReviewRatingResponseSchema:
    average_score, total_reviews = SellerReviewService(db_session).get_seller_review_rating(
        seller_id
    )
    return SellerReviewRatingResponseSchema(
        data=SellerReviewRatingSchema(
            average_score=average_score,
            total_reviews=total_reviews,
        )
    )

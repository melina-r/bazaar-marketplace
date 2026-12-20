from math import ceil
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.orders_client import OrdersServiceDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.api.schemas.review_summary_schemas import (
    ReviewSummaryResponseSchema,
    ReviewSummarySchema,
)
from app.api.schemas.seller_review_schemas import (
    CreateSellerReviewRequestSchema,
    ListSellerReviewsResponseSchema,
    SellerReviewRatingResponseSchema,
    SellerReviewRatingSchema,
    SellerReviewResponseSchema,
    SellerReviewsByOrderResponseSchema,
    SingleSellerReviewResponseSchema,
)
from app.services.models.create_seller_review_data import CreateSellerReviewData
from app.services.review_summary_service import ReviewSummaryService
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
    orders_service: OrdersServiceDependency,
    background_tasks: BackgroundTasks,
    payload: CreateSellerReviewRequestSchema,
) -> SingleSellerReviewResponseSchema:
    seller_review = SellerReviewService(db_session).create_seller_review(
        user,
        CreateSellerReviewData(
            order_id=payload.order_id,
            seller_id=payload.seller_id,
            score=payload.score,
            comment=payload.comment,
        ),
        orders_service,
    )
    background_tasks.add_task(ReviewSummaryService.run_refresh_safely, "seller", payload.seller_id)
    return SingleSellerReviewResponseSchema(
        data=SellerReviewResponseSchema.model_validate(seller_review)
    )


@router.get(
    "/seller-reviews/by-order/{order_id}",
    status_code=status.HTTP_200_OK,
    summary="List the current buyer's seller reviews for an order",
    description=(
        "Returns the authenticated buyer's seller reviews for the given order. "
        "Returns an empty list when the buyer has not reviewed the order's seller(s)."
    ),
)
def list_my_seller_reviews_for_order(
    db_session: DBSessionDependency,
    user: UserDependency,
    order_id: str,
) -> SellerReviewsByOrderResponseSchema:
    seller_reviews = SellerReviewService(db_session).list_seller_reviews_for_order(
        order_id=order_id,
        buyer_profile_id=user.profile_id,
    )
    return SellerReviewsByOrderResponseSchema(
        data=[SellerReviewResponseSchema.model_validate(sr) for sr in seller_reviews]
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


@router.get(
    "/seller-reviews/{seller_id}/summary",
    status_code=status.HTTP_200_OK,
    summary="Get AI-generated summary for a seller's reviews",
    description=(
        "Returns an AI-generated summary of all reviews for the given seller. "
        "The summary is cached and regenerated when new reviews are added."
    ),
)
def get_seller_review_summary(
    db_session: DBSessionDependency,
    seller_id: str,
) -> ReviewSummaryResponseSchema:
    summary, reviews_count = ReviewSummaryService(db_session).get_seller_summary(seller_id)
    return ReviewSummaryResponseSchema(
        data=ReviewSummarySchema(
            summary=summary,
            reviews_count=reviews_count,
        )
    )

from math import ceil
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.orders_client import OrdersServiceDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.api.schemas.product_review_schemas import (
    CreateProductReviewRequestSchema,
    ListProductReviewsResponseSchema,
    ProductReviewRatingResponseSchema,
    ProductReviewRatingSchema,
    ProductReviewResponseSchema,
    ProductReviewsByOrderResponseSchema,
    SingleProductReviewResponseSchema,
)
from app.api.schemas.review_summary_schemas import (
    ReviewSummaryResponseSchema,
    ReviewSummarySchema,
)
from app.services.models.create_product_review_data import CreateProductReviewData
from app.services.product_review_service import ProductReviewService
from app.services.review_summary_service import ReviewSummaryService

router = APIRouter(tags=["Product Review"])


@router.post(
    "/product-reviews",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new product review",
    description=(
        "Creates a product review for a given order. "
        "Only one review is allowed per (order, product, buyer)."
    ),
)
def create_product_review(
    db_session: DBSessionDependency,
    user: UserDependency,
    orders_service: OrdersServiceDependency,
    background_tasks: BackgroundTasks,
    payload: CreateProductReviewRequestSchema,
) -> SingleProductReviewResponseSchema:
    product_review = ProductReviewService(db_session).create_product_review(
        user,
        CreateProductReviewData(
            order_id=payload.order_id,
            product_id=payload.product_id,
            score=payload.score,
            comment=payload.comment,
        ),
        orders_service,
    )
    background_tasks.add_task(
        ReviewSummaryService.run_refresh_safely, "product", payload.product_id
    )
    return SingleProductReviewResponseSchema(
        data=ProductReviewResponseSchema.model_validate(product_review)
    )


@router.get(
    "/product-reviews/by-order/{order_id}",
    status_code=status.HTTP_200_OK,
    summary="List the current buyer's product reviews for an order",
    description=(
        "Returns the authenticated buyer's product reviews for the given order. "
        "Returns an empty list when the buyer has not reviewed any product in the order."
    ),
)
def list_my_product_reviews_for_order(
    db_session: DBSessionDependency,
    user: UserDependency,
    order_id: str,
) -> ProductReviewsByOrderResponseSchema:
    product_reviews = ProductReviewService(db_session).list_product_reviews_for_order(
        order_id=order_id,
        buyer_profile_id=user.profile_id,
    )
    return ProductReviewsByOrderResponseSchema(
        data=[ProductReviewResponseSchema.model_validate(pr) for pr in product_reviews]
    )


@router.get(
    "/product-reviews/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="List reviews for a product",
    description=(
        "Returns reviews for the given product, ordered by creation date (newest first). "
        "Use `page` and `pageSize` query parameters to paginate."
    ),
)
def list_product_reviews(
    db_session: DBSessionDependency,
    product_id: str,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
) -> ListProductReviewsResponseSchema:
    product_reviews, total = ProductReviewService(db_session).list_product_reviews_by_product_id(
        product_id=product_id,
        page=page,
        page_size=page_size,
    )

    total_pages = ceil(total / page_size) if total > 0 else 0
    return ListProductReviewsResponseSchema(
        data=[ProductReviewResponseSchema.model_validate(pr) for pr in product_reviews],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


@router.get(
    "/product-reviews/{product_id}/rating",
    status_code=status.HTTP_200_OK,
    summary="Get rating for a product",
    description=(
        "Returns the average score and total number of reviews for the given product. "
        "Returns zeros when the product has no reviews."
    ),
)
def get_product_review_rating(
    db_session: DBSessionDependency,
    product_id: str,
) -> ProductReviewRatingResponseSchema:
    average_score, total_reviews = ProductReviewService(db_session).get_product_review_rating(
        product_id
    )
    return ProductReviewRatingResponseSchema(
        data=ProductReviewRatingSchema(
            average_score=average_score,
            total_reviews=total_reviews,
        )
    )


@router.get(
    "/product-reviews/{product_id}/summary",
    status_code=status.HTTP_200_OK,
    summary="Get AI-generated summary for a product's reviews",
    description=(
        "Returns an AI-generated summary of all reviews for the given product. "
        "The summary is cached and regenerated when new reviews are added."
    ),
)
def get_product_review_summary(
    db_session: DBSessionDependency,
    product_id: str,
) -> ReviewSummaryResponseSchema:
    summary, reviews_count = ReviewSummaryService(db_session).get_product_summary(product_id)
    return ReviewSummaryResponseSchema(
        data=ReviewSummarySchema(
            summary=summary,
            reviews_count=reviews_count,
        )
    )

from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.api.schemas.product_review_schemas import (
    CreateProductReviewRequestSchema,
    ListProductReviewsResponseSchema,
    ProductReviewRatingResponseSchema,
    ProductReviewRatingSchema,
    ProductReviewResponseSchema,
    SingleProductReviewResponseSchema,
)
from app.services.models.create_product_review_data import CreateProductReviewData
from app.services.product_review_service import ProductReviewService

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
    payload: CreateProductReviewRequestSchema,
) -> SingleProductReviewResponseSchema:
    # TODO: validar contra el servicio de órdenes que la orden esté en estado "entregada"
    # antes de permitir la calificación (CA1 / CA3 de "Calificar producto y vendedor").
    product_review = ProductReviewService(db_session).create_product_review(
        user,
        CreateProductReviewData(
            order_id=payload.order_id,
            product_id=payload.product_id,
            score=payload.score,
            comment=payload.comment,
        ),
    )
    return SingleProductReviewResponseSchema(
        data=ProductReviewResponseSchema.model_validate(product_review)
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

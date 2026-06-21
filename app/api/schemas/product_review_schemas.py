from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.api.schemas.pagination_response_schemas import PaginationResponseSchema

MIN_SCORE = 1
MAX_SCORE = 5
MAX_COMMENT_LENGTH = 1000
MAX_ID_LENGTH = 255


class CreateProductReviewRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    order_id: str = Field(min_length=1, max_length=MAX_ID_LENGTH)
    product_id: str = Field(min_length=1, max_length=MAX_ID_LENGTH)
    score: int = Field(
        ge=MIN_SCORE,
        le=MAX_SCORE,
        description=f"Score between {MIN_SCORE} and {MAX_SCORE}",
    )
    comment: str | None = Field(default=None, max_length=MAX_COMMENT_LENGTH)


class ProductReviewResponseSchema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )

    id: int
    order_id: str
    product_id: str
    buyer_profile_id: str
    score: int
    comment: str | None
    created_at: datetime
    updated_at: datetime


class SingleProductReviewResponseSchema(BaseModel):
    data: ProductReviewResponseSchema


class ListProductReviewsResponseSchema(BaseModel):
    data: list[ProductReviewResponseSchema]
    pagination: PaginationResponseSchema


class ProductReviewsByOrderResponseSchema(BaseModel):
    data: list[ProductReviewResponseSchema]


class ProductReviewRatingSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    average_score: float
    total_reviews: int


class ProductReviewRatingResponseSchema(BaseModel):
    data: ProductReviewRatingSchema

from dataclasses import dataclass


@dataclass(frozen=True)
class CreateProductReviewData:
    order_id: str
    product_id: str
    score: int
    comment: str | None

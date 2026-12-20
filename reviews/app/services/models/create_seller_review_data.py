from dataclasses import dataclass


@dataclass(frozen=True)
class CreateSellerReviewData:
    order_id: str
    seller_id: str
    score: int
    comment: str | None

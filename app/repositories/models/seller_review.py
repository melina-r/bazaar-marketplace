from sqlalchemy import CheckConstraint, SmallInteger, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK, LargeStr, Str


class SellerReview(Base):
    __tablename__ = "seller_reviews"
    __table_args__ = (
        UniqueConstraint(
            "order_id",
            "seller_id",
            "buyer_profile_id",
            name="uq_seller_reviews_order_seller_buyer",
        ),
        CheckConstraint(
            "score BETWEEN 1 AND 5",
            name="ck_seller_reviews_score_range",
        ),
    )

    id: Mapped[IntPK]

    order_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    seller_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    buyer_profile_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    score: Mapped[int] = mapped_column(SmallInteger(), nullable=False)
    comment: Mapped[LargeStr | None] = mapped_column(nullable=True, default=None)
    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

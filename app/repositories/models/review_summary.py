from sqlalchemy import SmallInteger, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK, SmallStr, Str


class ReviewSummary(Base):
    __tablename__ = "review_summaries"
    __table_args__ = (
        UniqueConstraint(
            "entity_type",
            "entity_id",
            name="uq_review_summaries_entity_type_entity_id",
        ),
    )

    id: Mapped[IntPK]

    entity_type: Mapped[SmallStr] = mapped_column(nullable=False)
    entity_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    summary: Mapped[str] = mapped_column(Text(), nullable=False)
    reviews_count: Mapped[int] = mapped_column(SmallInteger(), nullable=False)
    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

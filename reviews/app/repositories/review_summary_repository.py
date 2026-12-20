from sqlalchemy import select
from sqlalchemy.orm import Session

from app.repositories.models.review_summary import ReviewSummary


class ReviewSummaryRepository:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    def get_by_entity(self, *, entity_type: str, entity_id: str) -> ReviewSummary | None:
        stmt = select(ReviewSummary).where(
            ReviewSummary.entity_type == entity_type,
            ReviewSummary.entity_id == entity_id,
        )
        return self._db_session.execute(stmt).scalar_one_or_none()

    def upsert(
        self,
        *,
        entity_type: str,
        entity_id: str,
        summary: str,
        reviews_count: int,
    ) -> ReviewSummary:
        existing = self.get_by_entity(entity_type=entity_type, entity_id=entity_id)

        if existing:
            existing.summary = summary
            existing.reviews_count = reviews_count
        else:
            existing = ReviewSummary(
                entity_type=entity_type,
                entity_id=entity_id,
                summary=summary,
                reviews_count=reviews_count,
            )
            self._db_session.add(existing)

        self._db_session.commit()
        self._db_session.refresh(existing)
        return existing

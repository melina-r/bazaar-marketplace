from typing import cast

from sqlalchemy import func, select
from sqlalchemy.orm import InstrumentedAttribute, Session

from app.api.dependencies.database import SessionLocal
from app.logger.application_logger import application_logger
from app.repositories.models.product_review import ProductReview
from app.repositories.models.seller_review import SellerReview
from app.repositories.review_summary_repository import ReviewSummaryRepository
from app.services.llm_summary_service import LLMSummaryService

_MIN_COMMENTS_TO_GENERATE = 5
_MIN_NEW_COMMENTS_TO_REGENERATE = 2
_MAX_COMMENTS_TO_SUMMARIZE = 20


class ReviewSummaryService:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session
        self._summary_repository = ReviewSummaryRepository(db_session)

    # ====================== READ (GET endpoints) ====================== #
    # Only reads the cached summary; never calls the LLM, so it is fast
    # and cannot fail because of Gemini or a missing API key.

    def get_product_summary(self, product_id: str) -> tuple[str, int]:
        return self._read_summary(entity_type="product", entity_id=product_id)

    def get_seller_summary(self, seller_id: str) -> tuple[str, int]:
        return self._read_summary(entity_type="seller", entity_id=seller_id)

    def _read_summary(self, *, entity_type: str, entity_id: str) -> tuple[str, int]:
        cached = self._summary_repository.get_by_entity(
            entity_type=entity_type, entity_id=entity_id
        )
        if cached is None:
            return "", 0
        return cached.summary, cached.reviews_count

    # ====================== WRITE (background task) ====================== #
    # Regenerates the cached summary via the LLM when enough new reviews
    # have accumulated. Meant to be run off the request path.

    @staticmethod
    def run_refresh_safely(entity_type: str, entity_id: str) -> None:
        """Background-task entry point: own DB session + swallow errors.

        The request-scoped session is already closed by the time a background
        task runs, and nothing catches an exception raised here, so we open our
        own session and log failures (e.g. Gemini down) instead of letting them
        surface as an unhandled background exception.
        """
        try:
            with SessionLocal() as db_session:
                service = ReviewSummaryService(db_session)
                if entity_type == "product":
                    service.refresh_product_summary(entity_id)
                else:
                    service.refresh_seller_summary(entity_id)
        except Exception:
            application_logger.emit_error(
                "Failed to refresh review summary",
                {"entity_type": entity_type, "entity_id": entity_id},
            )

    def refresh_product_summary(self, product_id: str) -> None:
        self._refresh_summary(
            entity_type="product",
            entity_id=product_id,
            model=ProductReview,
            id_column=ProductReview.product_id,
        )

    def refresh_seller_summary(self, seller_id: str) -> None:
        self._refresh_summary(
            entity_type="seller",
            entity_id=seller_id,
            model=SellerReview,
            id_column=SellerReview.seller_id,
        )

    def _refresh_summary(
        self,
        *,
        entity_type: str,
        entity_id: str,
        model: type[ProductReview] | type[SellerReview],
        id_column: InstrumentedAttribute[str],
    ) -> None:
        total_with_comments: int = self._db_session.execute(
            select(func.count())
            .select_from(model)
            .where(id_column == entity_id, model.comment.is_not(None))
        ).scalar_one()

        if total_with_comments < _MIN_COMMENTS_TO_GENERATE:
            return

        cached = self._summary_repository.get_by_entity(
            entity_type=entity_type, entity_id=entity_id
        )

        if cached is not None:
            new_comments = total_with_comments - cached.reviews_count
            if new_comments < _MIN_NEW_COMMENTS_TO_REGENERATE:
                return

        # comment is non-None here because of the is_not(None) filter, so the
        # rows are (score, comment) pairs; cast narrows the column's str | None.
        reviews = cast(
            "list[tuple[int, str]]",
            self._db_session.execute(
                select(model.score, model.comment)
                .where(id_column == entity_id, model.comment.is_not(None))
                .order_by(model.created_at.desc())
                .limit(_MAX_COMMENTS_TO_SUMMARIZE)
            ).all(),
        )

        summary_text = LLMSummaryService().generate_summary(
            reviews=reviews, entity_type=entity_type
        )

        self._summary_repository.upsert(
            entity_type=entity_type,
            entity_id=entity_id,
            summary=summary_text,
            reviews_count=total_with_comments,
        )

        application_logger.emit_info(
            "Review summary regenerated",
            {
                "entity_type": entity_type,
                "entity_id": entity_id,
                "reviews_count": total_with_comments,
            },
        )

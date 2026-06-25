import pytest
from sqlalchemy.orm import Session

from app.repositories.models.product_review import ProductReview
from app.services import review_summary_service
from app.services.review_summary_service import ReviewSummaryService

_GENERATED_SUMMARY = "resumen de prueba"


class _FakeLLMSummaryService:
    """Stands in for the real Gemini-backed service so tests never hit the LLM."""

    def generate_summary(self, *, reviews: list[tuple[int, str]], entity_type: str) -> str:
        return _GENERATED_SUMMARY


@pytest.fixture(autouse=True)
def _fake_llm(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(review_summary_service, "LLMSummaryService", _FakeLLMSummaryService)


def _add_product_reviews(
    db_session: Session,
    product_id: str,
    count: int,
    *,
    start: int = 0,
    with_comment: bool = True,
) -> None:
    for i in range(start, start + count):
        db_session.add(
            ProductReview(
                order_id=f"order-{i}",
                product_id=product_id,
                buyer_profile_id=f"buyer-{i}",
                score=5,
                comment="muy bueno" if with_comment else None,
            )
        )
    db_session.commit()


class TestRefreshProductSummary:
    def test_generates_and_caches_summary_with_enough_reviews(self, db_session: Session) -> None:
        _add_product_reviews(db_session, "product-1", 5)
        service = ReviewSummaryService(db_session)

        service.refresh_product_summary("product-1")

        summary, reviews_count = service.get_product_summary("product-1")
        assert summary == _GENERATED_SUMMARY
        assert reviews_count == 5

    def test_does_not_generate_below_minimum(self, db_session: Session) -> None:
        _add_product_reviews(db_session, "product-1", 4)
        service = ReviewSummaryService(db_session)

        service.refresh_product_summary("product-1")

        summary, reviews_count = service.get_product_summary("product-1")
        assert summary == ""
        assert reviews_count == 0

    def test_skips_regeneration_below_new_review_threshold(self, db_session: Session) -> None:
        _add_product_reviews(db_session, "product-1", 5)
        service = ReviewSummaryService(db_session)
        service.refresh_product_summary("product-1")

        # Only 1 new review (< _MIN_NEW_COMMENTS_TO_REGENERATE) → no regeneration.
        _add_product_reviews(db_session, "product-1", 1, start=5)
        service.refresh_product_summary("product-1")

        _, reviews_count = service.get_product_summary("product-1")
        assert reviews_count == 5

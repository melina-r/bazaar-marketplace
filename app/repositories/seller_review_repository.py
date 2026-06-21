from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.exceptions.conflict_error import ConflictError
from app.repositories.models.seller_review import SellerReview


class SellerReviewRepository:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    def create_seller_review(
        self,
        *,
        buyer_profile_id: str,
        order_id: str,
        seller_id: str,
        score: int,
        comment: str | None,
    ) -> SellerReview:
        seller_review = SellerReview(
            order_id=order_id,
            seller_id=seller_id,
            buyer_profile_id=buyer_profile_id,
            score=score,
            comment=comment,
        )

        try:
            self._db_session.add(seller_review)
            self._db_session.commit()
            self._db_session.refresh(seller_review)
        except IntegrityError as exception:
            self._db_session.rollback()
            raise ConflictError(
                f"A review for order '{order_id}' and seller "
                f"'{seller_id}' already exists for this buyer"
            ) from exception

        return seller_review

    def list_seller_reviews_by_seller_id(
        self,
        *,
        seller_id: str,
        page: int,
        page_size: int,
    ) -> tuple[list[SellerReview], int]:
        total = self._db_session.execute(
            select(func.count())
            .select_from(SellerReview)
            .where(SellerReview.seller_id == seller_id)
        ).scalar_one()

        items_stmt = (
            select(SellerReview)
            .where(SellerReview.seller_id == seller_id)
            .order_by(SellerReview.created_at.desc(), SellerReview.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        items = list(self._db_session.execute(items_stmt).scalars().all())
        return items, total

    def list_by_order_and_buyer(
        self,
        *,
        order_id: str,
        buyer_profile_id: str,
    ) -> list[SellerReview]:
        stmt = (
            select(SellerReview)
            .where(
                SellerReview.order_id == order_id,
                SellerReview.buyer_profile_id == buyer_profile_id,
            )
            .order_by(SellerReview.created_at.desc(), SellerReview.id.desc())
        )
        return list(self._db_session.execute(stmt).scalars().all())

    def get_rating_by_seller_id(self, seller_id: str) -> tuple[float, int]:
        row = self._db_session.execute(
            select(
                func.coalesce(func.avg(SellerReview.score), 0.0),
                func.count(),
            ).where(SellerReview.seller_id == seller_id)
        ).one()
        average, total = row
        return float(average), int(total)

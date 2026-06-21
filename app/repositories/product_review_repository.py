from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.exceptions.conflict_error import ConflictError
from app.repositories.models.product_review import ProductReview


class ProductReviewRepository:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    def create_product_review(
        self,
        *,
        buyer_profile_id: str,
        order_id: str,
        product_id: str,
        score: int,
        comment: str | None,
    ) -> ProductReview:
        product_review = ProductReview(
            order_id=order_id,
            product_id=product_id,
            buyer_profile_id=buyer_profile_id,
            score=score,
            comment=comment,
        )

        try:
            self._db_session.add(product_review)
            self._db_session.commit()
            self._db_session.refresh(product_review)
        except IntegrityError as exception:
            self._db_session.rollback()
            raise ConflictError(
                f"A review for order '{order_id}' and product "
                f"'{product_id}' already exists for this buyer"
            ) from exception

        return product_review

    def list_product_reviews_by_product_id(
        self,
        *,
        product_id: str,
        page: int,
        page_size: int,
    ) -> tuple[list[ProductReview], int]:
        total = self._db_session.execute(
            select(func.count())
            .select_from(ProductReview)
            .where(ProductReview.product_id == product_id)
        ).scalar_one()

        items_stmt = (
            select(ProductReview)
            .where(ProductReview.product_id == product_id)
            .order_by(ProductReview.created_at.desc(), ProductReview.id.desc())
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
    ) -> list[ProductReview]:
        stmt = (
            select(ProductReview)
            .where(
                ProductReview.order_id == order_id,
                ProductReview.buyer_profile_id == buyer_profile_id,
            )
            .order_by(ProductReview.created_at.desc(), ProductReview.id.desc())
        )
        return list(self._db_session.execute(stmt).scalars().all())

    def get_rating_by_product_id(self, product_id: str) -> tuple[float, int]:
        row = self._db_session.execute(
            select(
                func.coalesce(func.avg(ProductReview.score), 0.0),
                func.count(),
            ).where(ProductReview.product_id == product_id)
        ).one()
        average, total = row
        return float(average), int(total)

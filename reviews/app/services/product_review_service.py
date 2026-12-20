from sqlalchemy.orm import Session

from app.repositories.models.product_review import ProductReview
from app.repositories.product_review_repository import ProductReviewRepository
from app.services.models.create_product_review_data import CreateProductReviewData
from app.services.models.user import User
from app.services.order_validation_service import OrderValidationService
from app.services.protocols.orders_service import OrdersService


class ProductReviewService:
    def __init__(self, db_session: Session) -> None:
        self._product_review_repository = ProductReviewRepository(db_session)

    def create_product_review(
        self,
        user: User,
        data: CreateProductReviewData,
        orders_service: OrdersService,
    ) -> ProductReview:
        OrderValidationService(orders_service).assert_order_is_reviewable(user, data.order_id)
        return self._product_review_repository.create_product_review(
            buyer_profile_id=user.profile_id,
            order_id=data.order_id,
            product_id=data.product_id,
            score=data.score,
            comment=data.comment,
        )

    def list_product_reviews_by_product_id(
        self,
        *,
        product_id: str,
        page: int,
        page_size: int,
    ) -> tuple[list[ProductReview], int]:
        return self._product_review_repository.list_product_reviews_by_product_id(
            product_id=product_id,
            page=page,
            page_size=page_size,
        )

    def list_product_reviews_for_order(
        self,
        *,
        order_id: str,
        buyer_profile_id: str,
    ) -> list[ProductReview]:
        return self._product_review_repository.list_by_order_and_buyer(
            order_id=order_id,
            buyer_profile_id=buyer_profile_id,
        )

    def get_product_review_rating(self, product_id: str) -> tuple[float, int]:
        return self._product_review_repository.get_rating_by_product_id(product_id)

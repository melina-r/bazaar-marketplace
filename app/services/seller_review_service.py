from sqlalchemy.orm import Session

from app.repositories.models.seller_review import SellerReview
from app.repositories.seller_review_repository import SellerReviewRepository
from app.services.models.create_seller_review_data import CreateSellerReviewData
from app.services.models.user import User
from app.services.order_validation_service import OrderValidationService
from app.services.protocols.orders_service import OrdersService


class SellerReviewService:
    def __init__(self, db_session: Session) -> None:
        self._seller_review_repository = SellerReviewRepository(db_session)

    def create_seller_review(
        self,
        user: User,
        data: CreateSellerReviewData,
        orders_service: OrdersService,
    ) -> SellerReview:
        OrderValidationService(orders_service).assert_order_is_reviewable(user, data.order_id)
        return self._seller_review_repository.create_seller_review(
            buyer_profile_id=user.profile_id,
            order_id=data.order_id,
            seller_id=data.seller_id,
            score=data.score,
            comment=data.comment,
        )

    def list_seller_reviews_by_seller_id(
        self,
        *,
        seller_id: str,
        page: int,
        page_size: int,
    ) -> tuple[list[SellerReview], int]:
        return self._seller_review_repository.list_seller_reviews_by_seller_id(
            seller_id=seller_id,
            page=page,
            page_size=page_size,
        )

    def list_seller_reviews_for_order(
        self,
        *,
        order_id: str,
        buyer_profile_id: str,
    ) -> list[SellerReview]:
        return self._seller_review_repository.list_by_order_and_buyer(
            order_id=order_id,
            buyer_profile_id=buyer_profile_id,
        )

    def get_seller_review_rating(self, seller_id: str) -> tuple[float, int]:
        return self._seller_review_repository.get_rating_by_seller_id(seller_id)

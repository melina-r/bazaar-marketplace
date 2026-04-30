from sqlalchemy.orm import Session

from app.exceptions.not_allowed_error import NotAllowedError
from app.repositories.models.product import Product
from app.repositories.product_repository import ProductRepository
from app.services.models.create_product_data import CreateProductData
from app.services.models.update_product_data import UpdateProductData
from app.services.models.user import User


class ProductService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._product_repository = ProductRepository(db_session)

    # ====================== MANAGING ====================== #

    def create_product(
        self,
        user: User,
        product_data: CreateProductData,
    ) -> Product:
        return self._product_repository.create_product(
            user,
            product_data,
        )

    def update_product(
        self,
        user: User,
        product_id: int,
        product_data: UpdateProductData,
    ) -> Product:
        product = self._product_repository.get_product_by_id(product_id)
        if product.seller_id() != user.user_profile_id():
            raise NotAllowedError(f"Not allowed to update product '{product_id}'")

        return self._product_repository.update_product(
            user,
            product,
            product_data,
        )

    # # ====================== QUERYING ====================== #

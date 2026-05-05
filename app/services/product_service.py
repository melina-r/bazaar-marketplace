from sqlalchemy.orm import Session

from app.exceptions.not_allowed_error import NotAllowedError
from app.repositories.models.product import Product
from app.repositories.product_repository import ProductRepository
from app.services.models.create_product_data import CreateProductData
from app.services.models.product_category import ProductCategory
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

    # ====================== QUERYING ====================== #

    def get_product_by_id(self, product_id: int) -> Product:
        return self._product_repository.get_product_by_id(product_id)

    def get_products_by_ids(self, product_ids: list[int]) -> list[Product]:
        return self._product_repository.get_products_by_ids(product_ids)

    def get_catalog(
        self,
        page: int,
        page_size: int,
        search_term: str | None = None,
        categories: list[ProductCategory] | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
    ) -> tuple[list[Product], int]:
        return self._product_repository.get_catalog(
            page=page,
            page_size=page_size,
            search_term=search_term,
            categories=categories,
            min_price=min_price,
            max_price=max_price,
        )

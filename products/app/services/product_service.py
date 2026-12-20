from sqlalchemy.orm import Session

from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.product import Product
from app.repositories.models.product_status_history_record import ProductStatusHistoryRecord
from app.repositories.product_repository import ProductRepository
from app.services.models.admin_update_product_data import AdminUpdateProductData
from app.services.models.catalog_sort import CatalogSort
from app.services.models.create_product_data import CreateProductData
from app.services.models.product_category import ProductCategory
from app.services.models.update_product_data import UpdateProductData
from app.services.models.user import User


class ProductService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._product_repository = ProductRepository(db_session)

    # ====================== MANAGING - PRODUCTS ====================== #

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
        product = self._product_repository.get_product_by_product_id(user, product_id)
        if product.seller_id() != user.profile_id():
            raise PermissionsError(f"Not allowed to update product '{product_id}'")

        return self._product_repository.update_product(
            user,
            product,
            product_data,
        )

    # ====================== QUERYING - PRODUCTS ====================== #

    def get_products_of_user(self, user: User) -> list[Product]:
        return self._product_repository.get_products_of_user(user)

    def get_product_by_product_id(self, user: User, product_id: int) -> Product:
        return self._product_repository.get_product_by_product_id(user, product_id)

    def get_products_by_product_ids(
        self,
        user: User,
        optional_product_ids: list[int] | None,
    ) -> list[Product]:
        return self._product_repository.get_products_by_product_ids(user, optional_product_ids)

    # ====================== QUERYING - CATALOG ====================== #

    def get_catalog(
        self,
        page: int,
        page_size: int,
        user: User | None = None,
        search_term: str | None = None,
        categories: list[ProductCategory] | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        sort: CatalogSort | None = None,
    ) -> tuple[list[Product], int]:
        return self._product_repository.get_catalog(
            user=user,
            page=page,
            page_size=page_size,
            search_term=search_term,
            categories=categories,
            min_price=min_price,
            max_price=max_price,
            sort=sort,
        )

    def get_seller_listings(
        self,
        seller_id: str,
        page: int,
        page_size: int,
    ) -> tuple[list[Product], int]:
        return self._product_repository.get_seller_listings(
            seller_id=seller_id,
            page=page,
            page_size=page_size,
        )

    # ====================== MANAGING - ADMIN ====================== #

    def admin_update_product(
        self,
        user: User,
        product_id: int,
        product_data: AdminUpdateProductData,
    ) -> Product:
        if not user.is_admin():
            raise PermissionsError("Admin role required")

        product = self._product_repository.get_product_by_product_id(user, product_id)

        return self._product_repository.admin_update_product(
            user,
            product,
            product_data,
        )

    # ====================== QUERYING - ADMIN ====================== #

    def admin_get_product_by_product_id(self, user: User, product_id: int) -> Product:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        return self._product_repository.get_product_by_product_id(user, product_id)

    def admin_get_products(
        self,
        user: User,
        page: int,
        page_size: int,
        query: str | None = None,
    ) -> tuple[list[Product], int]:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        return self._product_repository.get_products(user, page, page_size, query=query)

    def admin_get_product_status_history(
        self,
        user: User,
        product_id: int,
    ) -> list[ProductStatusHistoryRecord]:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        return self._product_repository.get_product_status_history(user, product_id)

    # ====================== MANAGING - SELLER ====================== #

    def block_seller(self, user: User, seller_id: str) -> None:
        self._product_repository.block_seller(user, seller_id)

    def activate_seller(self, user: User, seller_id: str) -> None:
        self._product_repository.activate_seller(user, seller_id)

    # ====================== MANAGING - STOCK LOCKS ====================== #

    def lock_stock(self, order_id: int, items: list[tuple[int, int]]) -> None:
        self._product_repository.lock_stock(order_id, items)

    def release_stock(self, order_id: int) -> None:
        self._product_repository.release_stock(order_id)

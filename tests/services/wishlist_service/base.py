from collections.abc import Generator

from gridfs.grid_file import Database
import pytest
from sqlalchemy.orm import Session

from app.clients.models.product import Product
from app.exceptions.not_found_error import NotFoundError
from app.services.models.add_wishlist_item_data import AddWishlistItemData
from app.services.models.user import User
from app.services.models.user_roles import UserRole
from app.services.wishlist_service import WishlistService


class FakeProductsService:
    def __init__(
        self,
        stock_by_product: dict[str, int],
        status_by_product: dict[str, str] | None = None,
    ) -> None:
        self._stock_by_product = stock_by_product
        self._status_by_product = status_by_product or {}

    def get_product(self, product_id: str) -> Product:
        if product_id not in self._stock_by_product:
            raise NotFoundError(f"Product '{product_id}' not found")
        return self._product(product_id)

    def get_products(self, product_ids: list[str]) -> list[Product]:
        return [self._product(pid) for pid in product_ids if pid in self._stock_by_product]

    def _product(self, product_id: str) -> Product:
        return Product(
            id=product_id,
            title=f"Title {product_id}",
            unit_price=10.0,
            image_uris=[f"http://img/{product_id}.jpg"],
            stock=self._stock_by_product[product_id],
            status=self._status_by_product.get(product_id, "active"),
        )


class WishlistServiceTestBase:
    @pytest.fixture(autouse=True)
    def setup(self, database: Database) -> Generator[None, None, None]:
        self.database = database
        self._products_service = FakeProductsService(
            stock_by_product={
                "product-1": 100,
                "product-2": 100,
            }
        )
        self._db_session = database.session()
        self._wishlist_service = WishlistService(self._db_session)
        yield

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _user(self) -> User:
        return User(self._user_id(), self._role())

    def _another_user(self) -> User:
        return User("another_user_id", self._role())

    def _add_item_data(
        self,
        product_id: str = "product-1",
    ) -> AddWishlistItemData:
        return AddWishlistItemData(product_id=product_id)

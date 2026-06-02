from collections.abc import Generator

import pytest
from pymongo.database import Database

from app.clients.models.product import Product
from app.exceptions.not_found_error import NotFoundError
from app.services.cart_service import CartService
from app.services.models.add_cart_item_data import AddCartItemData
from app.services.models.user import User
from app.services.models.user_role import UserRole


class FakeProductsService:
    def __init__(
        self,
        stock_by_product: dict[str, int],
        status_by_product: dict[str, str] | None = None,
    ) -> None:
        self._stock_by_product = stock_by_product
        self._status_by_product = status_by_product or {}

    def get_product(self, user: User, product_id: str) -> Product:
        if product_id not in self._stock_by_product:
            raise NotFoundError(f"Product '{product_id}' not found")
        return self._product(product_id)

    def get_products(self, user: User, product_ids: list[str]) -> list[Product]:
        return [self._product(pid) for pid in product_ids if pid in self._stock_by_product]

    def _product(self, product_id: str) -> Product:
        return Product(
            id=product_id,
            seller_id=f"seller-{product_id}",
            title=f"Title {product_id}",
            unit_price=10.0,
            image_uris=[f"http://img/{product_id}.jpg"],
            stock=self._stock_by_product[product_id],
            status=self._status_by_product.get(product_id, "active"),
        )


class CartServiceTestBase:
    @pytest.fixture(autouse=True)
    def setup(self, mongo_database: Database) -> Generator[None, None, None]:
        self.mongo_database = mongo_database
        self._products_service = FakeProductsService(
            stock_by_product={
                "product-1": 100,
                "product-2": 100,
            }
        )
        self._cart_service = CartService(
            database=self.mongo_database,
            products_service=self._products_service,
        )

        yield

    def _user_profile_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _user_id(self) -> str:
        return "firebase-uid-test"

    def _user(self) -> User:
        return User(self._user_id(), self._user_profile_id(), self._role())

    def _another_user(self) -> User:
        return User("another-firebase-uid", "another_user_profile_id", self._role())

    def _add_item_data(
        self,
        product_id: str = "product-1",
        quantity: int = 1,
    ) -> AddCartItemData:
        return AddCartItemData(product_id=product_id, quantity=quantity)

    def _service_with_stock(self, stock_by_product: dict[str, int]) -> CartService:
        return CartService(
            database=self.mongo_database,
            products_service=FakeProductsService(stock_by_product=stock_by_product),
        )

    def _service_with_status(
        self,
        stock_by_product: dict[str, int],
        status_by_product: dict[str, str],
    ) -> CartService:
        return CartService(
            database=self.mongo_database,
            products_service=FakeProductsService(
                stock_by_product=stock_by_product,
                status_by_product=status_by_product,
            ),
        )

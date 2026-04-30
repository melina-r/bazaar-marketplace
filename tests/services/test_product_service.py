from collections.abc import Generator

import pytest
from sqlalchemy.orm import Session

from app.exceptions.not_allowed_error import NotAllowedError
from app.exceptions.not_found_error import NotFoundError
from app.services.models.create_product_data import CreateProductData
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.update_product_data import UpdateProductData
from app.services.models.user import User
from app.services.models.user_role import UserRole
from app.services.product_service import ProductService


class TestProductService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self.db_session = db_session
        self._product_service = ProductService(db_session=self.db_session)

        yield

    # ====================== ACCESSING ====================== #

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _user_profile_id(self) -> str:
        return "1"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _user(self) -> User:
        return User(
            self._user_id(),
            self._user_profile_id(),
            self._role(),
        )

    def _product_category(self) -> ProductCategory:
        return ProductCategory.ELECTRONICS

    def _another_product_category(self) -> ProductCategory:
        return ProductCategory.FASHION

    def _product_title(self) -> str:
        return "Smartphone"

    def _another_product_title(self) -> str:
        return "T-Shirt"

    def _product_description(self) -> str:
        return "A brand new smartphone with amazing features."

    def _another_product_description(self) -> str:
        return "A comfortable and stylish t-shirt made from high-quality materials."

    def _product_image_uris(self) -> list[str]:
        return ["http://example.com/image1.jpg", "http://example.com/image2.jpg"]

    def _another_product_image_uris(self) -> list[str]:
        return ["http://example.com/image3.jpg", "http://example.com/image4.jpg"]

    def _product_unit_price(self) -> float:
        return 499.99

    def _another_product_unit_price(self) -> float:
        return 19.99

    def _product_stock(self) -> int:
        return 100

    def _another_product_stock(self) -> int:
        return 200

    def _create_product_data(self) -> CreateProductData:
        return CreateProductData(
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            initial_stock=self._product_stock(),
            status=ProductStatus.ACTIVE,
        )

    def _update_product_data(self) -> UpdateProductData:
        return UpdateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=self._another_product_unit_price(),
            stock=self._another_product_stock(),
            status=ProductStatus.ACTIVE,
        )

    # ====================== TESTS - CREATE USER PROFILE ====================== #

    def test_create_product(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(
            self._user(),
            product_data,
        )

        assert created_product.id() is not None
        assert created_product.seller_id() == self._user_profile_id()
        assert created_product.category() == product_data.category()
        assert created_product.title() == product_data.title()
        assert created_product.description() == product_data.description()
        assert created_product.image_uris() == product_data.image_uris()
        assert created_product.unit_price() == product_data.unit_price()
        assert created_product.stock() == product_data.initial_stock()
        assert created_product.status() == product_data.status()
        assert created_product.created_at() is not None
        assert created_product.updated_at() is not None

    def test_create_multiple_products(self) -> None:
        product_data_1 = self._create_product_data()

        created_product_1 = self._product_service.create_product(
            self._user(),
            product_data_1,
        )

        product_data_2 = CreateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=self._another_product_unit_price(),
            initial_stock=self._another_product_stock(),
            status=ProductStatus.ACTIVE,
        )

        created_product_2 = self._product_service.create_product(
            self._user(),
            product_data_2,
        )

        assert created_product_1.id() is not None
        assert created_product_2.id() is not None
        assert created_product_1.id() != created_product_2.id()

    def test_create_product_with_massive_unit_price(self) -> None:
        product_data = CreateProductData(
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=10**17,
            initial_stock=self._product_stock(),
            status=ProductStatus.ACTIVE,
        )

        created_product = self._product_service.create_product(self._user(), product_data)

        assert created_product.id() is not None
        assert created_product.unit_price() == 10**17

    def test_create_product_with_massive_stock(self) -> None:
        product_data = CreateProductData(
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            initial_stock=10**8,
            status=ProductStatus.ACTIVE,
        )

        created_product = self._product_service.create_product(self._user(), product_data)

        assert created_product.id() is not None
        assert created_product.stock() == 10**8

    # ====================== TESTS - UPDATE USER PROFILE ====================== #

    def test_update_product(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)
        created_product_updated_at = created_product.updated_at()

        update_product_data = self._update_product_data()

        updated_product = self._product_service.update_product(
            self._user(),
            created_product.id(),
            update_product_data,
        )

        assert updated_product.id() == created_product.id()
        assert updated_product.seller_id() == self._user_profile_id()
        assert updated_product.category() == update_product_data.category()
        assert updated_product.title() == update_product_data.title()
        assert updated_product.description() == update_product_data.description()
        assert updated_product.image_uris() == update_product_data.image_uris()
        assert updated_product.unit_price() == update_product_data.unit_price()
        assert updated_product.stock() == update_product_data.stock()
        assert updated_product.status() == update_product_data.status()
        assert updated_product.created_at() == created_product.created_at()
        assert updated_product.updated_at() != created_product_updated_at

    def test_update_non_existent_product(self) -> None:
        non_existent_product_id = 9999
        update_product_data = self._update_product_data()

        with pytest.raises(NotFoundError, match=f"Product '{non_existent_product_id}' not found"):
            self._product_service.update_product(
                self._user(),
                product_id=non_existent_product_id,
                product_data=update_product_data,
            )

    def test_update_product_with_massive_unit_price(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        update_product_data = UpdateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=10**17,
            stock=self._another_product_stock(),
            status=ProductStatus.ACTIVE,
        )

        updated_product = self._product_service.update_product(
            self._user(),
            created_product.id(),
            update_product_data,
        )

        assert updated_product.id() == created_product.id()
        assert updated_product.unit_price() == 10**17

    def test_update_product_with_massive_stock(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        update_product_data = UpdateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=self._another_product_unit_price(),
            stock=10**8,
            status=ProductStatus.ACTIVE,
        )

        updated_product = self._product_service.update_product(
            self._user(),
            created_product.id(),
            update_product_data,
        )

        assert updated_product.id() == created_product.id()
        assert updated_product.stock() == 10**8

    def test_update_product_with_unauthorized_user(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)
        product_id = created_product.id()

        update_product_data = self._update_product_data()

        with pytest.raises(
            NotAllowedError,
            match=f"Not allowed to update product '{product_id}'",
        ):
            self._product_service.update_product(
                User(
                    user_id="another_user_id",
                    user_profile_id="another_user_profile_id",
                    user_role=UserRole.CUSTOMER,
                ),
                product_id,
                update_product_data,
            )

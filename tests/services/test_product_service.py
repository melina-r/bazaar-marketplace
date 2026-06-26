from collections.abc import Generator

import pytest
from sqlalchemy.orm import Session

from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.product import Product
from app.repositories.models.stock_lock import StockLock
from app.repositories.models.stock_lock_item import StockLockItem
from app.services.models.admin_update_product_data import AdminUpdateProductData
from app.services.models.create_product_data import CreateProductData
from app.services.models.product_admin_status import ProductAdminStatus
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

    def _admin_user(self) -> User:
        return User(
            user_id="admin_user_id",
            user_profile_id="admin_user_profile_id",
            user_role=UserRole.ADMIN,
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

    def _admin_update_product_data(self) -> AdminUpdateProductData:
        return AdminUpdateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=self._another_product_unit_price(),
            stock=self._another_product_stock(),
            status=ProductStatus.ACTIVE,
            admin_status=ProductAdminStatus.BLOCKED,
        )

    # ====================== TESTS - CREATE PRODUCT ====================== #

    def test_create_product(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(
            self._user(),
            product_data,
        )

        assert created_product.id() is not None
        assert created_product.seller_id() == self._user_profile_id()
        assert created_product.seller_blocked() is False
        assert created_product.category() == product_data.category()
        assert created_product.title() == product_data.title()
        assert created_product.description() == product_data.description()
        assert created_product.image_uris() == product_data.image_uris()
        assert created_product.unit_price() == product_data.unit_price()
        assert created_product.stock() == product_data.initial_stock()
        assert created_product.status() == product_data.status()
        assert created_product.admin_status() == ProductAdminStatus.ALLOWED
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

    # ====================== TESTS - UPDATE PRODUCT ====================== #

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
        assert created_product.admin_status() == ProductAdminStatus.ALLOWED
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
            PermissionsError,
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

    # ====================== TESTS - GET PRODUCT OF USER ====================== #

    def test_get_products_of_user_with_no_products(self) -> None:
        fetched_products = self._product_service.get_products_of_user(
            self._user(),
        )

        assert len(fetched_products) == 0

    def test_get_products_of_user_with_one_product(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        fetched_products = self._product_service.get_products_of_user(
            self._user(),
        )

        assert len(fetched_products) == 1
        fetched_product = fetched_products[0]
        assert fetched_product.id() == created_product.id()
        assert fetched_product.seller_id() == created_product.seller_id()
        assert fetched_product.category() == created_product.category()
        assert fetched_product.title() == created_product.title()
        assert fetched_product.description() == created_product.description()
        assert fetched_product.image_uris() == created_product.image_uris()
        assert fetched_product.unit_price() == created_product.unit_price()
        assert fetched_product.stock() == created_product.stock()
        assert fetched_product.status() == created_product.status()
        assert fetched_product.created_at() == created_product.created_at()
        assert fetched_product.updated_at() == created_product.updated_at()

    def test_get_products_of_user_with_multiple_products(self) -> None:
        first_product_data = self._create_product_data()

        first_created_product = self._product_service.create_product(
            self._user(), first_product_data
        )

        second_product_data = CreateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=self._another_product_unit_price(),
            initial_stock=self._another_product_stock(),
            status=ProductStatus.ACTIVE,
        )

        second_created_product = self._product_service.create_product(
            self._user(),
            second_product_data,
        )

        fetched_products = self._product_service.get_products_of_user(
            self._user(),
        )

        assert len(fetched_products) == 2

        fetched_first_product = next(
            p for p in fetched_products if p.id() == first_created_product.id()
        )
        assert fetched_first_product.seller_id() == first_created_product.seller_id()
        assert fetched_first_product.category() == first_created_product.category()
        assert fetched_first_product.title() == first_created_product.title()
        assert fetched_first_product.description() == first_created_product.description()
        assert fetched_first_product.image_uris() == first_created_product.image_uris()
        assert fetched_first_product.unit_price() == first_created_product.unit_price()
        assert fetched_first_product.stock() == first_created_product.stock()
        assert fetched_first_product.status() == first_created_product.status()
        assert fetched_first_product.created_at() == first_created_product.created_at()
        assert fetched_first_product.updated_at() == first_created_product.updated_at()

        fetched_second_product = next(
            p for p in fetched_products if p.id() == second_created_product.id()
        )
        assert fetched_second_product.seller_id() == second_created_product.seller_id()
        assert fetched_second_product.category() == second_created_product.category()
        assert fetched_second_product.title() == second_created_product.title()
        assert fetched_second_product.description() == second_created_product.description()
        assert fetched_second_product.image_uris() == second_created_product.image_uris()
        assert fetched_second_product.unit_price() == second_created_product.unit_price()
        assert fetched_second_product.stock() == second_created_product.stock()
        assert fetched_second_product.status() == second_created_product.status()
        assert fetched_second_product.created_at() == second_created_product.created_at()
        assert fetched_second_product.updated_at() == second_created_product.updated_at()

    # ====================== TESTS - GET PRODUCT BY ID ====================== #

    def test_get_product_by_id(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        fetched_product = self._product_service.get_product_by_product_id(
            self._user(), created_product.id()
        )

        assert fetched_product.id() == created_product.id()
        assert fetched_product.seller_id() == created_product.seller_id()
        assert fetched_product.category() == created_product.category()
        assert fetched_product.title() == created_product.title()
        assert fetched_product.description() == created_product.description()
        assert fetched_product.image_uris() == created_product.image_uris()
        assert fetched_product.unit_price() == created_product.unit_price()
        assert fetched_product.stock() == created_product.stock()
        assert fetched_product.status() == created_product.status()
        assert fetched_product.created_at() == created_product.created_at()
        assert fetched_product.updated_at() == created_product.updated_at()

    def test_get_nonexistent_product_by_id(self) -> None:
        non_existent_product_id = 9999

        with pytest.raises(NotFoundError, match=f"Product '{non_existent_product_id}' not found"):
            self._product_service.get_product_by_product_id(self._user(), non_existent_product_id)

    # ====================== TESTS - GET PRODUCTS BY IDS ====================== #

    def test_get_products_by_ids(self) -> None:
        first_product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )
        second_product = self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._another_product_category(),
                title=self._another_product_title(),
                description=self._another_product_description(),
                image_uris=self._another_product_image_uris(),
                unit_price=self._another_product_unit_price(),
                initial_stock=self._another_product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )

        products = self._product_service.get_products_by_product_ids(
            self._user(),
            [first_product.id(), second_product.id()],
        )

        returned_ids = sorted(product.id() for product in products)
        assert returned_ids == sorted([first_product.id(), second_product.id()])

    def test_get_products_by_ids_with_empty_list(self) -> None:
        self._product_service.create_product(self._user(), self._create_product_data())

        products = self._product_service.get_products_by_product_ids(self._user(), [])

        assert products == []

    def test_get_products_by_ids_with_partial_match(self) -> None:
        created_product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )

        products = self._product_service.get_products_by_product_ids(
            self._user(), [created_product.id(), 9999]
        )

        returned_ids = [product.id() for product in products]
        assert returned_ids == [created_product.id()]

    def test_get_products_by_ids_includes_non_active_products(self) -> None:
        active_product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )
        paused_product = self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._another_product_category(),
                title=self._another_product_title(),
                description=self._another_product_description(),
                image_uris=self._another_product_image_uris(),
                unit_price=self._another_product_unit_price(),
                initial_stock=self._another_product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )
        self._product_service.update_product(
            self._user(),
            paused_product.id(),
            UpdateProductData(
                category=ProductCategory(paused_product.category()),
                title=paused_product.title(),
                description=paused_product.description(),
                image_uris=paused_product.image_uris(),
                unit_price=paused_product.unit_price(),
                stock=paused_product.stock(),
                status=ProductStatus.PAUSED,
            ),
        )

        products = self._product_service.get_products_by_product_ids(
            self._user(),
            [active_product.id(), paused_product.id()],
        )

        returned_ids = sorted(product.id() for product in products)
        assert returned_ids == sorted([active_product.id(), paused_product.id()])

    # ====================== TESTS - GET CATALOG ====================== #

    def _create_catalog_product(
        self,
        category: ProductCategory = ProductCategory.ELECTRONICS,
        title: str = "Smartphone",
        description: str = "A brand new smartphone with amazing features.",
        unit_price: float = 499.99,
        initial_stock: int = 100,
        product_status: ProductStatus = ProductStatus.ACTIVE,
    ) -> Product:
        return self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=category,
                title=title,
                description=description,
                image_uris=self._product_image_uris(),
                unit_price=unit_price,
                initial_stock=initial_stock,
                status=product_status,
            ),
        )

    def test_get_catalog_returns_active_products_with_stock(self) -> None:
        active = self._create_catalog_product(title="Active product")
        paused = self._create_catalog_product(title="Paused product")
        self._product_service.update_product(
            self._user(),
            paused.id(),
            UpdateProductData(
                category=ProductCategory(paused.category()),
                title=paused.title(),
                description=paused.description(),
                image_uris=paused.image_uris(),
                unit_price=paused.unit_price(),
                stock=paused.stock(),
                status=ProductStatus.PAUSED,
            ),
        )

        products, total = self._product_service.get_catalog(page=1, page_size=20)

        assert total == 1
        assert [p.id() for p in products] == [active.id()]

    def test_get_catalog_excludes_products_without_stock(self) -> None:
        with_stock = self._create_catalog_product(title="With stock")
        no_stock = self._create_catalog_product(title="No stock")
        self._product_service.update_product(
            self._user(),
            no_stock.id(),
            UpdateProductData(
                category=ProductCategory(no_stock.category()),
                title=no_stock.title(),
                description=no_stock.description(),
                image_uris=no_stock.image_uris(),
                unit_price=no_stock.unit_price(),
                stock=0,
                status=ProductStatus.ACTIVE,
            ),
        )

        products, total = self._product_service.get_catalog(page=1, page_size=20)

        assert total == 1
        assert [p.id() for p in products] == [with_stock.id()]

    def test_get_catalog_orders_by_created_at_desc(self) -> None:
        first = self._create_catalog_product(title="First")
        second = self._create_catalog_product(title="Second")
        third = self._create_catalog_product(title="Third")

        products, _ = self._product_service.get_catalog(page=1, page_size=20)

        assert [p.id() for p in products] == [third.id(), second.id(), first.id()]

    def test_get_catalog_filters_by_categories(self) -> None:
        electronics = self._create_catalog_product(
            category=ProductCategory.ELECTRONICS,
            title="Phone",
        )
        self._create_catalog_product(
            category=ProductCategory.FASHION,
            title="Shirt",
        )

        products, total = self._product_service.get_catalog(
            page=1,
            page_size=20,
            categories=[ProductCategory.ELECTRONICS],
        )

        assert total == 1
        assert [p.id() for p in products] == [electronics.id()]

    def test_get_catalog_filters_by_price_range(self) -> None:
        self._create_catalog_product(title="Cheap", unit_price=10.0)
        mid = self._create_catalog_product(title="Mid", unit_price=100.0)
        self._create_catalog_product(title="Expensive", unit_price=500.0)

        products, total = self._product_service.get_catalog(
            page=1,
            page_size=20,
            min_price=50,
            max_price=200,
        )

        assert total == 1
        assert [p.id() for p in products] == [mid.id()]

    def test_get_catalog_searches_by_title_or_description(self) -> None:
        title_match = self._create_catalog_product(title="Wireless headphones")
        desc_match = self._create_catalog_product(
            title="Generic name",
            description="Includes the word headphones somewhere here",
        )
        self._create_catalog_product(title="T-Shirt", description="Cotton fabric")

        products, total = self._product_service.get_catalog(
            page=1,
            page_size=20,
            search_term="headphones",
        )

        assert total == 2
        ids = sorted(p.id() for p in products)
        assert ids == sorted([title_match.id(), desc_match.id()])

    def test_get_catalog_pagination(self) -> None:
        created = [self._create_catalog_product(title=f"Product {i}") for i in range(5)]

        page_1, total = self._product_service.get_catalog(page=1, page_size=2)
        page_2, _ = self._product_service.get_catalog(page=2, page_size=2)
        page_3, _ = self._product_service.get_catalog(page=3, page_size=2)

        assert total == 5
        assert [p.id() for p in page_1] == [created[4].id(), created[3].id()]
        assert [p.id() for p in page_2] == [created[2].id(), created[1].id()]
        assert [p.id() for p in page_3] == [created[0].id()]

    def test_get_catalog_excludes_products_from_blocked_sellers(self) -> None:
        product = self._create_catalog_product(title="From blocked seller")

        products, total = self._product_service.get_catalog(page=1, page_size=20)

        assert total == 1
        assert products[0].id() == product.id()

        self._product_service.block_seller(self._admin_user(), product.seller_id())

        products, total = self._product_service.get_catalog(page=1, page_size=20)

        assert total == 0
        assert products == []

    # ====================== TESTS - ADMIN UPDATE PRODUCT ====================== #

    def test_admin_update_product(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)
        created_product_updated_at = created_product.updated_at()

        update_product_data = self._admin_update_product_data()

        updated_product = self._product_service.admin_update_product(
            self._admin_user(),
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
        assert updated_product.admin_status() == update_product_data.admin_status()
        assert updated_product.created_at() == created_product.created_at()
        assert updated_product.updated_at() != created_product_updated_at

    def test_admin_update_non_existent_product(self) -> None:
        non_existent_product_id = 9999
        update_product_data = self._admin_update_product_data()

        with pytest.raises(NotFoundError, match=f"Product '{non_existent_product_id}' not found"):
            self._product_service.admin_update_product(
                self._admin_user(),
                product_id=non_existent_product_id,
                product_data=update_product_data,
            )

    def test_admin_update_product_with_massive_unit_price(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        update_product_data = AdminUpdateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=10**17,
            stock=self._another_product_stock(),
            status=ProductStatus.ACTIVE,
            admin_status=ProductAdminStatus.BLOCKED,
        )

        updated_product = self._product_service.admin_update_product(
            self._admin_user(),
            created_product.id(),
            update_product_data,
        )

        assert updated_product.id() == created_product.id()
        assert updated_product.unit_price() == 10**17

    def test_admin_update_product_with_massive_stock(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        update_product_data = AdminUpdateProductData(
            category=self._another_product_category(),
            title=self._another_product_title(),
            description=self._another_product_description(),
            image_uris=self._another_product_image_uris(),
            unit_price=self._another_product_unit_price(),
            stock=10**8,
            status=ProductStatus.ACTIVE,
            admin_status=ProductAdminStatus.BLOCKED,
        )

        updated_product = self._product_service.admin_update_product(
            self._admin_user(),
            created_product.id(),
            update_product_data,
        )

        assert updated_product.id() == created_product.id()
        assert updated_product.stock() == 10**8

    def test_admin_update_product_requires_admin_role(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        update_product_data = self._admin_update_product_data()

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._product_service.admin_update_product(
                User(
                    user_id="customer_user_id",
                    user_profile_id="customer_profile_id",
                    user_role=UserRole.CUSTOMER,
                ),
                created_product.id(),
                update_product_data,
            )

    # ====================== TESTS - ADMIN GET PRODUCT BY ID ====================== #

    def test_admin_get_product_by_id(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        fetched_product = self._product_service.admin_get_product_by_product_id(
            self._admin_user(),
            created_product.id(),
        )

        assert fetched_product.id() == created_product.id()
        assert fetched_product.seller_id() == created_product.seller_id()
        assert fetched_product.category() == created_product.category()
        assert fetched_product.title() == created_product.title()
        assert fetched_product.description() == created_product.description()
        assert fetched_product.image_uris() == created_product.image_uris()
        assert fetched_product.unit_price() == created_product.unit_price()
        assert fetched_product.stock() == created_product.stock()
        assert fetched_product.status() == created_product.status()
        assert fetched_product.created_at() == created_product.created_at()
        assert fetched_product.updated_at() == created_product.updated_at()

    def test_admin_get_nonexistent_product_by_id(self) -> None:
        non_existent_product_id = 9999

        with pytest.raises(NotFoundError, match=f"Product '{non_existent_product_id}' not found"):
            self._product_service.admin_get_product_by_product_id(
                self._admin_user(),
                non_existent_product_id,
            )

    def test_admin_get_product_by_id_requires_admin_role(self) -> None:
        product_data = self._create_product_data()

        created_product = self._product_service.create_product(self._user(), product_data)

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._product_service.admin_get_product_by_product_id(
                User(
                    user_id="customer_user_id",
                    user_profile_id="customer_profile_id",
                    user_role=UserRole.CUSTOMER,
                ),
                created_product.id(),
            )

    # ====================== TESTS - ADMIN GET PRODUCTS ====================== #

    def test_admin_get_products_with_no_products(self) -> None:
        products, total = self._product_service.admin_get_products(
            self._admin_user(), page=1, page_size=20
        )

        assert len(products) == 0
        assert total == 0

    def test_admin_get_products(self) -> None:
        first_product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )
        second_product = self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._another_product_category(),
                title=self._another_product_title(),
                description=self._another_product_description(),
                image_uris=self._another_product_image_uris(),
                unit_price=self._another_product_unit_price(),
                initial_stock=self._another_product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )

        products, total = self._product_service.admin_get_products(
            self._admin_user(), page=1, page_size=20
        )

        returned_ids = sorted(product.id() for product in products)
        assert returned_ids == sorted([first_product.id(), second_product.id()])
        assert total == 2

    def test_admin_get_products_pagination(self) -> None:
        created = [
            self._product_service.create_product(
                self._user(),
                CreateProductData(
                    category=self._product_category(),
                    title=f"Product {i}",
                    description=self._product_description(),
                    image_uris=self._product_image_uris(),
                    unit_price=self._product_unit_price(),
                    initial_stock=self._product_stock(),
                    status=ProductStatus.ACTIVE,
                ),
            )
            for i in range(5)
        ]

        page_1, total_1 = self._product_service.admin_get_products(
            self._admin_user(), page=1, page_size=2
        )
        page_2, total_2 = self._product_service.admin_get_products(
            self._admin_user(), page=2, page_size=2
        )
        page_3, total_3 = self._product_service.admin_get_products(
            self._admin_user(), page=3, page_size=2
        )

        assert total_1 == 5
        assert total_2 == 5
        assert total_3 == 5
        assert [p.id() for p in page_1] == [created[4].id(), created[3].id()]
        assert [p.id() for p in page_2] == [created[2].id(), created[1].id()]
        assert [p.id() for p in page_3] == [created[0].id()]

    def test_admin_get_products_with_query_matching_title(self) -> None:
        matching_product = self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._product_category(),
                title="Smartphone Pro",
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                initial_stock=self._product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )
        self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._another_product_category(),
                title="T-Shirt",
                description=self._another_product_description(),
                image_uris=self._another_product_image_uris(),
                unit_price=self._another_product_unit_price(),
                initial_stock=self._another_product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )

        products, total = self._product_service.admin_get_products(
            self._admin_user(), page=1, page_size=20, query="smart"
        )

        assert [product.id() for product in products] == [matching_product.id()]
        assert total == 1

    def test_admin_get_products_with_query_matching_no_products(self) -> None:
        self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )

        products, total = self._product_service.admin_get_products(
            self._admin_user(), page=1, page_size=20, query="nonexistent"
        )

        assert len(products) == 0
        assert total == 0

    def test_admin_get_products_requires_admin_role(self) -> None:
        with pytest.raises(PermissionsError, match="Admin role required"):
            self._product_service.admin_get_products(
                User(
                    user_id="customer_user_id",
                    user_profile_id="customer_profile_id",
                    user_role=UserRole.CUSTOMER,
                ),
                page=1,
                page_size=20,
            )

    # ====================== TESTS - BLOCK/ACTIVATE SELLER ====================== #

    def test_block_seller_updates_all_seller_products(self) -> None:
        product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )

        self._product_service.block_seller(self._admin_user(), self._user().profile_id())

        fetched_product = self._product_service.admin_get_product_by_product_id(
            self._admin_user(),
            product.id(),
        )

        assert fetched_product.seller_blocked() is True
        assert fetched_product.status() == ProductStatus.ACTIVE
        assert fetched_product.admin_status() == ProductAdminStatus.BLOCKED

    def test_activate_seller_updates_all_seller_products(self) -> None:
        product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )

        self._product_service.block_seller(self._admin_user(), self._user().profile_id())
        self._product_service.activate_seller(self._admin_user(), self._user().profile_id())

        fetched_product = self._product_service.admin_get_product_by_product_id(
            self._admin_user(),
            product.id(),
        )

        assert fetched_product.seller_blocked() is False
        assert fetched_product.status() == ProductStatus.ACTIVE
        assert fetched_product.admin_status() == ProductAdminStatus.ALLOWED

    # ====================== TESTS - STATUS HISTORY ====================== #

    def test_update_product_status_creates_history_record(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        update_data = UpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=ProductStatus.PAUSED,
        )
        self._product_service.update_product(self._user(), created_product.id(), update_data)

        history = self._product_service.admin_get_product_status_history(
            self._admin_user(), created_product.id()
        )

        assert len(history) == 1
        assert history[0].changed_by() == self._user().profile_id()
        assert history[0].field_name() == "status"
        assert history[0].old_status() == ProductStatus.ACTIVE
        assert history[0].new_status() == ProductStatus.PAUSED

    # ====================== TESTS - STOCK LOCKS ====================== #

    def test_lock_stock_decrements_stock_and_is_idempotent(self) -> None:
        first_product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )
        second_product = self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._another_product_category(),
                title=self._another_product_title(),
                description=self._another_product_description(),
                image_uris=self._another_product_image_uris(),
                unit_price=self._another_product_unit_price(),
                initial_stock=self._another_product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )

        order_id = 42
        items = [(first_product.id(), 3), (second_product.id(), 5)]

        self._product_service.lock_stock(order_id, items)
        self._product_service.lock_stock(order_id, items)

        fetched_first_product = self._product_service.get_product_by_product_id(
            self._user(),
            first_product.id(),
        )
        fetched_second_product = self._product_service.get_product_by_product_id(
            self._user(),
            second_product.id(),
        )

        assert fetched_first_product.stock() == self._product_stock() - 3
        assert fetched_second_product.stock() == self._another_product_stock() - 5
        assert self.db_session.query(StockLock).count() == 1
        assert self.db_session.query(StockLockItem).count() == 2

    def test_lock_stock_rolls_back_when_stock_is_insufficient(self) -> None:
        first_product = self._product_service.create_product(
            self._user(),
            self._create_product_data(),
        )
        second_product = self._product_service.create_product(
            self._user(),
            CreateProductData(
                category=self._another_product_category(),
                title=self._another_product_title(),
                description=self._another_product_description(),
                image_uris=self._another_product_image_uris(),
                unit_price=self._another_product_unit_price(),
                initial_stock=self._another_product_stock(),
                status=ProductStatus.ACTIVE,
            ),
        )

        with pytest.raises(
            ConflictError,
            match=f"Insufficient stock for product {second_product.id()}",
        ):
            self._product_service.lock_stock(
                43,
                [(first_product.id(), 3), (second_product.id(), second_product.stock() + 1)],
            )

        assert (
            self._product_service.get_product_by_product_id(
                self._user(),
                first_product.id(),
            ).stock()
            == first_product.stock()
        )
        assert (
            self._product_service.get_product_by_product_id(
                self._user(),
                second_product.id(),
            ).stock()
            == second_product.stock()
        )
        assert self.db_session.query(StockLock).count() == 0
        assert self.db_session.query(StockLockItem).count() == 0

    def test_release_stock_restores_stock_and_removes_lock(self) -> None:
        product = self._product_service.create_product(self._user(), self._create_product_data())

        order_id = 44
        self._product_service.lock_stock(order_id, [(product.id(), 7)])

        locked_product = self._product_service.get_product_by_product_id(self._user(), product.id())
        assert locked_product.stock() == self._product_stock() - 7

        self._product_service.release_stock(order_id)

        released_product = self._product_service.get_product_by_product_id(
            self._user(),
            product.id(),
        )
        assert released_product.stock() == self._product_stock()
        assert self.db_session.query(StockLock).count() == 0
        assert self.db_session.query(StockLockItem).count() == 0

        with pytest.raises(NotFoundError, match=f"Stock lock for order '{order_id}' not found"):
            self._product_service.release_stock(order_id)

    def test_admin_update_product_status_creates_history_record(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        update_data = AdminUpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=ProductStatus.ACTIVE,
            admin_status=ProductAdminStatus.BLOCKED,
        )
        self._product_service.admin_update_product(
            self._admin_user(), created_product.id(), update_data
        )

        history = self._product_service.admin_get_product_status_history(
            self._admin_user(), created_product.id()
        )

        assert len(history) == 1
        assert history[0].changed_by() == self._admin_user().profile_id()
        assert history[0].field_name() == "admin_status"
        assert history[0].old_status() == ProductAdminStatus.ALLOWED
        assert history[0].new_status() == ProductAdminStatus.BLOCKED

    def test_get_product_status_history_returns_multiple_records_in_order(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        update_data_1 = UpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=ProductStatus.PAUSED,
        )
        self._product_service.update_product(
            self._user(),
            created_product.id(),
            update_data_1,
        )

        update_data_2 = AdminUpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=ProductStatus.PAUSED,
            admin_status=ProductAdminStatus.BLOCKED,
        )
        self._product_service.admin_update_product(
            self._admin_user(),
            created_product.id(),
            update_data_2,
        )

        history = self._product_service.admin_get_product_status_history(
            self._admin_user(), created_product.id()
        )

        assert len(history) == 2

        assert history[0].changed_by() == self._admin_user().profile_id()
        assert history[0].field_name() == "admin_status"
        assert history[0].old_status() == ProductAdminStatus.ALLOWED
        assert history[0].new_status() == ProductAdminStatus.BLOCKED

        assert history[1].changed_by() == self._user().profile_id()
        assert history[1].field_name() == "status"
        assert history[1].old_status() == ProductStatus.ACTIVE
        assert history[1].new_status() == ProductStatus.PAUSED

    def test_update_product_without_changing_status_does_not_create_history_record(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        update_data = UpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=created_product.status(),  # type: ignore
        )
        self._product_service.update_product(self._user(), created_product.id(), update_data)

        history = self._product_service.admin_get_product_status_history(
            self._admin_user(), created_product.id()
        )

        assert len(history) == 0

    def test_admin_update_product_without_changing_status_does_not_create_history(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        update_data = AdminUpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=created_product.status(),  # type: ignore
            admin_status=created_product.admin_status(),  # type: ignore
        )
        self._product_service.admin_update_product(
            self._admin_user(), created_product.id(), update_data
        )

        history = self._product_service.admin_get_product_status_history(
            self._admin_user(), created_product.id()
        )

        assert len(history) == 0

    def test_admin_update_product_changing_both_statuses_creates_two_history_records(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        update_data = AdminUpdateProductData(
            category=created_product.category(),  # type: ignore
            title=created_product.title(),
            description=created_product.description(),
            image_uris=created_product.image_uris(),
            unit_price=created_product.unit_price(),
            stock=created_product.stock(),
            status=ProductStatus.PAUSED,
            admin_status=ProductAdminStatus.BLOCKED,
        )
        self._product_service.admin_update_product(
            self._admin_user(), created_product.id(), update_data
        )

        history = self._product_service.admin_get_product_status_history(
            self._admin_user(), created_product.id()
        )

        assert len(history) == 2

        assert history[0].changed_by() == self._admin_user().profile_id()
        assert history[0].field_name() == "status"
        assert history[0].old_status() == ProductStatus.ACTIVE
        assert history[0].new_status() == ProductStatus.PAUSED

        assert history[1].changed_by() == self._admin_user().profile_id()
        assert history[1].field_name() == "admin_status"
        assert history[1].old_status() == ProductAdminStatus.ALLOWED
        assert history[1].new_status() == ProductAdminStatus.BLOCKED

    def test_get_product_status_history_requires_admin_role(self) -> None:
        created_product = self._product_service.create_product(
            self._user(), self._create_product_data()
        )

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._product_service.admin_get_product_status_history(
                self._user(), created_product.id()
            )

    def test_get_product_status_history_throws_not_found_for_nonexistent_product(self) -> None:
        non_existent_product_id = 9999

        with pytest.raises(NotFoundError, match=f"Product '{non_existent_product_id}' not found"):
            self._product_service.admin_get_product_status_history(
                self._admin_user(), non_existent_product_id
            )

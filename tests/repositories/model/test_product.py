from datetime import datetime

import pytest

from app.repositories.models.product import Product
from app.services.models.admin_update_product_data import AdminUpdateProductData
from app.services.models.create_product_data import CreateProductData
from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.update_product_data import UpdateProductData


class TestProduct:
    # ====================== PRIVATE - ACCESSING ====================== #

    def _product_id(self) -> int:
        return 1

    def _product_seller_id(self) -> str:
        return "1"

    def _product_seller_blocked(self) -> bool:
        return False

    def _product_category(self) -> ProductCategory:
        return ProductCategory.ELECTRONICS

    def _product_title(self) -> str:
        return "Smartphone"

    def _product_description(self) -> str:
        return "A brand new smartphone with amazing features."

    def _product_image_uris(self) -> list[str]:
        return ["http://example.com/image1.jpg", "http://example.com/image2.jpg"]

    def _product_unit_price(self) -> float:
        return 499.99

    def _product_stock(self) -> int:
        return 100

    def _product_admin_status(self) -> ProductAdminStatus:
        return ProductAdminStatus.ALLOWED

    def _product_status(self) -> ProductStatus:
        return ProductStatus.ACTIVE

    def _product_created_at(self) -> datetime:
        return datetime(2024, 6, 1, 12, 0, 0)

    def _product_updated_at(self) -> datetime:
        return self._product_created_at()

    # ====================== TESTS PRODUCT ====================== #

    def test_product(self) -> None:
        product = Product(
            id=self._product_id(),
            seller_id=self._product_seller_id(),
            seller_blocked=self._product_seller_blocked(),
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            stock=self._product_stock(),
            status=self._product_status(),
            admin_status=self._product_admin_status(),
            created_at=self._product_created_at(),
            updated_at=self._product_updated_at(),
        )

        assert product.id() == self._product_id()
        assert product.seller_id() == self._product_seller_id()
        assert product.category() == self._product_category()
        assert product.title() == self._product_title()
        assert product.description() == self._product_description()
        assert product.image_uris() == self._product_image_uris()
        assert product.unit_price() == self._product_unit_price()
        assert product.stock() == self._product_stock()
        assert product.status() == self._product_status()
        assert product.admin_status() == self._product_admin_status()
        assert product.created_at() == self._product_created_at()
        assert product.updated_at() == self._product_updated_at()

    def test_product_with_zero_stock(self) -> None:
        product = Product(
            id=self._product_id(),
            seller_id=self._product_seller_id(),
            seller_blocked=self._product_seller_blocked(),
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            stock=0,
            status=self._product_status(),
            admin_status=self._product_admin_status(),
            created_at=self._product_created_at(),
            updated_at=self._product_updated_at(),
        )

        assert product.stock() == 0

    def test_admin_status_returns_blocked_when_seller_is_blocked(self) -> None:
        product = Product(
            id=self._product_id(),
            seller_id=self._product_seller_id(),
            seller_blocked=True,
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            stock=self._product_stock(),
            status=self._product_status(),
            admin_status=ProductAdminStatus.ALLOWED,
            created_at=self._product_created_at(),
            updated_at=self._product_updated_at(),
        )

        assert product.admin_status() == ProductAdminStatus.BLOCKED

    # ====================== TESTS PRODUCT - ERRORS ====================== #

    def test_product_must_have_valid_category(self) -> None:
        with pytest.raises(ValueError, match="Invalid product category: INVALID_CATEGORY"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category="INVALID_CATEGORY",  # type: ignore
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                admin_status=self._product_admin_status(),
                status=self._product_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    def test_product_must_not_have_empty_title(self) -> None:
        with pytest.raises(ValueError, match="Product title cannot be empty"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category=self._product_category(),
                title="",
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    def test_product_must_not_have_empty_description(self) -> None:
        with pytest.raises(ValueError, match="Product description cannot be empty"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category=self._product_category(),
                title=self._product_title(),
                description="",
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    def test_product_must_have_at_least_one_image_uri(self) -> None:
        with pytest.raises(ValueError, match="Product must have at least one image URI"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=[],
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    def test_product_must_have_unit_price_bigger_than_zero(self) -> None:
        with pytest.raises(ValueError, match="Product unit price must be greater than zero"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=0.0,
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    def test_product_must_have_stock_bigger_than_or_equal_to_zero(self) -> None:
        with pytest.raises(ValueError, match="Product stock must be greater than or equal to zero"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=-1,
                status=self._product_status(),
                admin_status=self._product_admin_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    def test_product_must_have_valid_status(self) -> None:
        with pytest.raises(ValueError, match="Invalid product status: INVALID_STATUS"):
            Product(
                id=self._product_id(),
                seller_id=self._product_seller_id(),
                seller_blocked=self._product_seller_blocked(),
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status="INVALID_STATUS",  # type: ignore
                admin_status=self._product_admin_status(),
                created_at=self._product_created_at(),
                updated_at=self._product_updated_at(),
            )

    # ====================== TESTS CREATE PRODUCT DATA ====================== #

    def test_create_product_data(self) -> None:
        create_product_data = CreateProductData(
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            initial_stock=self._product_stock(),
            status=self._product_status(),
        )

        assert create_product_data.category() == self._product_category()
        assert create_product_data.title() == self._product_title()
        assert create_product_data.description() == self._product_description()
        assert create_product_data.image_uris() == self._product_image_uris()
        assert create_product_data.unit_price() == self._product_unit_price()
        assert create_product_data.initial_stock() == self._product_stock()
        assert create_product_data.status() == self._product_status()

    # ====================== TESTS CREATE PRODUCT DATA - ERRORS ====================== #

    def test_create_product_data_must_have_valid_category(self) -> None:
        with pytest.raises(ValueError, match="Invalid product category: INVALID_CATEGORY"):
            CreateProductData(
                category="INVALID_CATEGORY",  # type: ignore
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                initial_stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_create_product_data_must_not_have_empty_title(self) -> None:
        with pytest.raises(ValueError, match="Product title cannot be empty"):
            CreateProductData(
                category=self._product_category(),
                title="",
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                initial_stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_create_product_data_must_not_have_empty_description(self) -> None:
        with pytest.raises(ValueError, match="Product description cannot be empty"):
            CreateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description="",
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                initial_stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_create_product_data_must_not_have_empty_image_uris(self) -> None:
        with pytest.raises(ValueError, match="Product must have at least one image URI"):
            CreateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=[],
                unit_price=self._product_unit_price(),
                initial_stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_create_product_data_must_have_price_bigger_than_zero(self) -> None:
        with pytest.raises(ValueError, match="Product unit price must be greater than zero"):
            CreateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=0.0,
                initial_stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_create_product_data_must_have_stock_bigger_than_zero(self) -> None:
        with pytest.raises(ValueError, match="Product initial stock must be greater than zero"):
            CreateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                initial_stock=0,
                status=self._product_status(),
            )

    def test_create_product_data_must_have_valid_status(self) -> None:
        with pytest.raises(ValueError, match="Invalid product status: INVALID_STATUS"):
            CreateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                initial_stock=self._product_stock(),
                status="INVALID_STATUS",  # type: ignore
            )

    # ====================== TESTS UPDATE PRODUCT DATA ====================== #

    def test_update_product_data(self) -> None:
        update_product_data = UpdateProductData(
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            stock=self._product_stock(),
            status=self._product_status(),
        )

        assert update_product_data.category() == self._product_category()
        assert update_product_data.title() == self._product_title()
        assert update_product_data.description() == self._product_description()
        assert update_product_data.image_uris() == self._product_image_uris()
        assert update_product_data.unit_price() == self._product_unit_price()
        assert update_product_data.stock() == self._product_stock()
        assert update_product_data.status() == self._product_status()

    # ====================== TESTS UPDATE PRODUCT DATA - ERRORS ====================== #

    def test_update_product_data_must_have_valid_category(self) -> None:
        with pytest.raises(ValueError, match="Invalid product category: INVALID_CATEGORY"):
            UpdateProductData(
                category="INVALID_CATEGORY",  # type: ignore
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_update_product_data_must_not_have_empty_title(self) -> None:
        with pytest.raises(ValueError, match="Product title cannot be empty"):
            UpdateProductData(
                category=self._product_category(),
                title="",
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_update_product_data_must_not_have_empty_description(self) -> None:
        with pytest.raises(ValueError, match="Product description cannot be empty"):
            UpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description="",
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_update_product_data_must_not_have_empty_image_uris(self) -> None:
        with pytest.raises(ValueError, match="Product must have at least one image URI"):
            UpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=[],
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_update_product_data_must_have_price_bigger_than_zero(self) -> None:
        with pytest.raises(ValueError, match="Product unit price must be greater than zero"):
            UpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=0.0,
                stock=self._product_stock(),
                status=self._product_status(),
            )

    def test_update_product_data_must_have_stock_bigger_than_or_equal_to_zero(self) -> None:
        with pytest.raises(ValueError, match="Product stock must be greater than or equal to zero"):
            UpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=-1,
                status=self._product_status(),
            )

    def test_update_product_data_must_have_valid_status(self) -> None:
        with pytest.raises(ValueError, match="Invalid product status: INVALID_STATUS"):
            UpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status="INVALID_STATUS",  # type: ignore
            )

    # ====================== TESTS ADMIN UPDATE PRODUCT DATA ====================== #

    def test_admin_update_product_data(self) -> None:

        admin_update_product_data = AdminUpdateProductData(
            category=self._product_category(),
            title=self._product_title(),
            description=self._product_description(),
            image_uris=self._product_image_uris(),
            unit_price=self._product_unit_price(),
            stock=self._product_stock(),
            status=self._product_status(),
            admin_status=self._product_admin_status(),
        )

        assert admin_update_product_data.category() == self._product_category()
        assert admin_update_product_data.title() == self._product_title()
        assert admin_update_product_data.description() == self._product_description()
        assert admin_update_product_data.image_uris() == self._product_image_uris()
        assert admin_update_product_data.unit_price() == self._product_unit_price()
        assert admin_update_product_data.stock() == self._product_stock()
        assert admin_update_product_data.status() == self._product_status()
        assert admin_update_product_data.admin_status() == self._product_admin_status()

    # ====================== TESTS ADMIN UPDATE PRODUCT DATA - ERRORS ====================== #

    def test_admin_update_product_data_must_have_valid_category(self) -> None:
        with pytest.raises(ValueError, match="Invalid product category: INVALID_CATEGORY"):
            AdminUpdateProductData(
                category="INVALID_CATEGORY",  # type: ignore
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_not_have_empty_title(self) -> None:
        with pytest.raises(ValueError, match="Product title cannot be empty"):
            AdminUpdateProductData(
                category=self._product_category(),
                title="",
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_not_have_empty_description(self) -> None:
        with pytest.raises(ValueError, match="Product description cannot be empty"):
            AdminUpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description="",
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_not_have_empty_image_uris(self) -> None:
        with pytest.raises(ValueError, match="Product must have at least one image URI"):
            AdminUpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=[],
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_have_price_bigger_than_zero(self) -> None:
        with pytest.raises(ValueError, match="Product unit price must be greater than zero"):
            AdminUpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=0.0,
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_have_stock_bigger_than_or_equal_to_zero(self) -> None:
        with pytest.raises(ValueError, match="Product stock must be greater than or equal to zero"):
            AdminUpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=-1,
                status=self._product_status(),
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_have_valid_status(self) -> None:
        with pytest.raises(ValueError, match="Invalid product status: INVALID_STATUS"):
            AdminUpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status="INVALID_STATUS",  # type: ignore
                admin_status=self._product_admin_status(),
            )

    def test_admin_update_product_data_must_have_valid_admin_status(self) -> None:
        with pytest.raises(ValueError, match="Invalid product admin status: INVALID_ADMIN_STATUS"):
            AdminUpdateProductData(
                category=self._product_category(),
                title=self._product_title(),
                description=self._product_description(),
                image_uris=self._product_image_uris(),
                unit_price=self._product_unit_price(),
                stock=self._product_stock(),
                status=self._product_status(),
                admin_status="INVALID_ADMIN_STATUS",  # type: ignore
            )

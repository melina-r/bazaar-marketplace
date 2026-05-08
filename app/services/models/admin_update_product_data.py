from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus


class AdminUpdateProductData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        category: ProductCategory,
        title: str,
        description: str,
        image_uris: list[str],
        unit_price: float,
        stock: int,
        status: ProductStatus,
        admin_status: ProductAdminStatus,
    ) -> None:
        if category not in ProductCategory:
            raise ValueError(f"Invalid product category: {category}")
        if not title:
            raise ValueError("Product title cannot be empty")
        if not description:
            raise ValueError("Product description cannot be empty")
        if not image_uris:
            raise ValueError("Product must have at least one image URI")
        if unit_price <= 0:
            raise ValueError("Product unit price must be greater than zero")
        if stock < 0:
            raise ValueError("Product stock must be greater than or equal to zero")
        if status not in ProductStatus:
            raise ValueError(f"Invalid product status: {status}")
        if admin_status not in ProductAdminStatus:
            raise ValueError(f"Invalid product admin status: {admin_status}")

        self._category = category
        self._title = title
        self._description = description
        self._image_uris = image_uris
        self._unit_price = unit_price
        self._stock = stock
        self._status = status
        self._admin_status = admin_status

    # ====================== ACCESSING ====================== #

    def category(self) -> ProductCategory:
        return self._category

    def title(self) -> str:
        return self._title

    def description(self) -> str:
        return self._description

    def image_uris(self) -> list[str]:
        return self._image_uris

    def unit_price(self) -> float:
        return self._unit_price

    def stock(self) -> int:
        return self._stock

    def status(self) -> ProductStatus:
        return self._status

    def admin_status(self) -> ProductAdminStatus:
        return self._admin_status

import json
from datetime import datetime

from sqlalchemy import Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, Float, Int, IntPK, LargeStr, Str
from app.repositories.models.product_status_history_record import ProductStatusHistoryRecord
from app.services.models.admin_update_product_data import AdminUpdateProductData
from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.update_product_data import UpdateProductData
from app.services.models.user import User


class Product(Base):
    __tablename__ = "products"

    _id: Mapped[IntPK] = mapped_column("id")

    _seller_id: Mapped[Str] = mapped_column("seller_id", nullable=False)
    _seller_blocked: Mapped[bool] = mapped_column("seller_blocked", nullable=False, default=False)
    _category: Mapped[Str] = mapped_column("category", nullable=False)
    _title: Mapped[Str] = mapped_column("title", nullable=False)
    _description: Mapped[LargeStr] = mapped_column("description", nullable=False)
    _image_uris: Mapped[str] = mapped_column("image_uris", Text(), nullable=False)
    _unit_price: Mapped[Float] = mapped_column("unit_price", nullable=False)
    _stock: Mapped[Int] = mapped_column("stock", nullable=False)
    _status: Mapped[Str] = mapped_column("status", nullable=False)
    _admin_status: Mapped[Str] = mapped_column("admin_status", nullable=False)
    _status_history: Mapped[list["ProductStatusHistoryRecord"]] = relationship(
        "ProductStatusHistoryRecord",
        back_populates="_product",
        order_by="desc(ProductStatusHistoryRecord._created_at)",
    )

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)
    _updated_at: Mapped[AutoDateTime] = mapped_column("updated_at", nullable=False)

    # ====================== PRIVATE - ENCODE/DECODE IMAGES ====================== #

    def _encode_image_uris(self, image_uris: list[str]) -> str:
        return json.dumps(image_uris)

    def _decode_image_uris(self, image_uris_str: str) -> list[str]:
        image_uris: list[str] = json.loads(image_uris_str)
        return image_uris

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: int | None,
        seller_id: str,
        seller_blocked: bool,
        category: ProductCategory,
        title: str,
        description: str,
        image_uris: list[str],
        unit_price: float,
        stock: int,
        status: ProductStatus,
        admin_status: ProductAdminStatus,
        created_at: datetime,
        updated_at: datetime,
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

        self._id = id  # type: ignore
        self._seller_id = seller_id
        self._seller_blocked = seller_blocked
        self._category = category
        self._title = title
        self._description = description
        self._image_uris = self._encode_image_uris(image_uris)
        self._unit_price = unit_price
        self._stock = stock
        self._status = status
        self._admin_status = admin_status
        self._created_at = created_at
        self._updated_at = updated_at

    # ====================== ACCESSING ====================== #

    def id(self) -> int:
        return self._id

    def seller_id(self) -> str:
        return self._seller_id

    def seller_blocked(self) -> bool:
        return self._seller_blocked

    def category(self) -> str:
        return self._category

    def title(self) -> str:
        return self._title

    def description(self) -> str:
        return self._description

    def image_uris(self) -> list[str]:
        return self._decode_image_uris(self._image_uris)

    def unit_price(self) -> float:
        return self._unit_price

    def stock(self) -> int:
        return self._stock

    def decrease_stock(self, quantity: int) -> None:
        if quantity <= 0:
            raise ValueError("Product stock decrement must be greater than zero")
        if quantity > self._stock:
            raise ValueError("Product stock cannot be negative")

        self._stock -= quantity
        self._updated_at = datetime.now()

    def increase_stock(self, quantity: int) -> None:
        if quantity <= 0:
            raise ValueError("Product stock increment must be greater than zero")

        self._stock += quantity
        self._updated_at = datetime.now()

    def admin_status(self) -> str:
        if self._seller_blocked:
            return ProductAdminStatus.BLOCKED
        return self._admin_status

    def status(self) -> str:
        return self._status

    def status_history(self) -> list[ProductStatusHistoryRecord]:
        return self._status_history

    def created_at(self) -> datetime:
        return self._created_at

    def updated_at(self) -> datetime:
        return self._updated_at

    # ====================== SYNC ====================== #

    def syncronize_with(self, user: User, update_data: UpdateProductData) -> None:
        self._category = update_data.category()
        self._title = update_data.title()
        self._description = update_data.description()
        self._image_uris = self._encode_image_uris(update_data.image_uris())
        self._unit_price = update_data.unit_price()
        self._stock = update_data.stock()
        self._syncronize_status(user, update_data.status())
        self._updated_at = datetime.now()

    def admin_syncronize_with(self, user: User, update_data: AdminUpdateProductData) -> None:
        self._category = update_data.category()
        self._title = update_data.title()
        self._description = update_data.description()
        self._image_uris = self._encode_image_uris(update_data.image_uris())
        self._unit_price = update_data.unit_price()
        self._stock = update_data.stock()
        self._syncronize_admin_status(user, update_data.admin_status())
        self._syncronize_status(user, update_data.status())
        self._updated_at = datetime.now()

    def _syncronize_status(self, user: User, new_status: ProductStatus) -> None:
        if new_status != self._status:
            self._status_history.append(
                ProductStatusHistoryRecord(
                    id=None,
                    product_id=self._id,
                    changed_by=user.profile_id(),
                    field_name="status",
                    old_status=self._status,
                    new_status=new_status,
                )
            )
            self._status = new_status

    def _syncronize_admin_status(self, user: User, new_admin_status: ProductAdminStatus) -> None:
        if new_admin_status != self._admin_status:
            self._status_history.append(
                ProductStatusHistoryRecord(
                    id=None,
                    product_id=self._id,
                    changed_by=user.profile_id(),
                    field_name="admin_status",
                    old_status=self._admin_status,
                    new_status=new_admin_status,
                )
            )
            self._admin_status = new_admin_status

    # ====================== BLOCK/ACTIVATE ====================== #

    def block_seller(self) -> None:
        self._seller_blocked = True
        self._updated_at = datetime.now()

    def activate_seller(self) -> None:
        self._seller_blocked = False
        self._updated_at = datetime.now()

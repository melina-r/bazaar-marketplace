from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, Int, IntPK, Str

if TYPE_CHECKING:
    from app.repositories.models.product import Product


class ProductStatusHistoryRecord(Base):
    __tablename__ = "product_status_history_records"

    _id: Mapped[IntPK] = mapped_column("id")

    _product_id: Mapped[Int] = mapped_column(ForeignKey("products.id"))
    _changed_by: Mapped[Str] = mapped_column("changed_by", nullable=False)
    _field_name: Mapped[Str] = mapped_column("field_name", nullable=False)
    _old_status: Mapped[Str] = mapped_column("old_value", nullable=False)
    _new_status: Mapped[Str] = mapped_column("new_status", nullable=False)

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)

    _product: Mapped["Product"] = relationship("Product", back_populates="_status_history")

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: int | None,
        product_id: int,
        changed_by: str,
        field_name: str,
        old_status: str,
        new_status: str,
    ) -> None:
        self._id = id  # type: ignore
        self._product_id = product_id
        self._changed_by = changed_by
        self._field_name = field_name
        self._old_status = old_status
        self._new_status = new_status
        self._created_at = datetime.now()

    # ====================== ACCESSING ====================== #

    def id(self) -> int:
        return self._id

    def product_id(self) -> int:
        return self._product_id

    def changed_by(self) -> str:
        return self._changed_by

    def field_name(self) -> str:
        return self._field_name

    def old_status(self) -> str:
        return self._old_status

    def new_status(self) -> str:
        return self._new_status

    def created_at(self) -> datetime:
        return self._created_at

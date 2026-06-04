from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, IntPK

if TYPE_CHECKING:
    from app.repositories.models.stock_lock_item import StockLockItem


class StockLock(Base):
    __tablename__ = "stock_locks"

    _order_id: Mapped[IntPK] = mapped_column("order_id")
    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)

    _items: Mapped[list["StockLockItem"]] = relationship(
        "StockLockItem",
        back_populates="_stock_lock",
        cascade="all, delete-orphan",
        order_by="StockLockItem._product_id",
    )

    def __init__(self, order_id: int, created_at: datetime | None = None) -> None:
        self._order_id = order_id
        self._created_at = created_at or datetime.now()
        self._items = []

    def order_id(self) -> int:
        return self._order_id

    def created_at(self) -> datetime:
        return self._created_at

    def items(self) -> list["StockLockItem"]:
        return self._items

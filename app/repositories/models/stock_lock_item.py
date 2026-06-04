from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import Base, Int

if TYPE_CHECKING:
    from app.repositories.models.stock_lock import StockLock


class StockLockItem(Base):
    __tablename__ = "stock_lock_items"

    _order_id: Mapped[Int] = mapped_column(
        "order_id",
        ForeignKey("stock_locks.order_id", ondelete="CASCADE"),
        primary_key=True,
    )
    _product_id: Mapped[Int] = mapped_column(
        "product_id", ForeignKey("products.id"), primary_key=True
    )
    _quantity: Mapped[Int] = mapped_column("quantity", nullable=False)

    _stock_lock: Mapped["StockLock"] = relationship("StockLock", back_populates="_items")

    def __init__(self, order_id: int, product_id: int, quantity: int) -> None:
        if quantity <= 0:
            raise ValueError("Stock lock item quantity must be greater than zero")

        self._order_id = order_id
        self._product_id = product_id
        self._quantity = quantity

    def order_id(self) -> int:
        return self._order_id

    def product_id(self) -> int:
        return self._product_id

    def quantity(self) -> int:
        return self._quantity

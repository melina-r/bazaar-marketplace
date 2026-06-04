from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import Base, IntPK, Money, Str

if TYPE_CHECKING:
    from app.repositories.models.order import Order


class OrderItem(Base):
    __tablename__ = "order_items"

    _id: Mapped[IntPK] = mapped_column("id")

    _order_id: Mapped[int] = mapped_column("order_id", ForeignKey("orders.id"), nullable=False)
    _seller_id: Mapped[Str] = mapped_column("seller_id", nullable=False, index=True)
    _product_id: Mapped[Str] = mapped_column("product_id", nullable=False)
    _title: Mapped[Str] = mapped_column("title", nullable=False)
    _quantity: Mapped[int] = mapped_column("quantity", nullable=False)
    _unit_price: Mapped[Money] = mapped_column("unit_price", nullable=False)

    _order: Mapped[Order] = relationship("Order", back_populates="_items")

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: int | None,
        order_id: int,
        seller_id: str,
        product_id: str,
        title: str,
        quantity: int,
        unit_price: Decimal,
    ) -> None:
        if not seller_id:
            raise ValueError("OrderItem seller_id cannot be empty")
        if not product_id:
            raise ValueError("OrderItem product_id cannot be empty")
        if not title:
            raise ValueError("OrderItem title cannot be empty")
        if quantity <= 0:
            raise ValueError("OrderItem quantity must be greater than zero")
        if unit_price <= 0:
            raise ValueError("OrderItem unit_price must be greater than zero")

        self._id = id  # type: ignore[assignment]
        self._order_id = order_id
        self._seller_id = seller_id
        self._product_id = product_id
        self._title = title
        self._quantity = quantity
        self._unit_price = unit_price

    # ====================== ACCESSING ====================== #

    def id(self) -> int:
        return self._id

    def order_id(self) -> int:
        return self._order_id

    def seller_id(self) -> str:
        return self._seller_id

    def product_id(self) -> str:
        return self._product_id

    def title(self) -> str:
        return self._title

    def quantity(self) -> int:
        return self._quantity

    def unit_price(self) -> Decimal:
        return self._unit_price

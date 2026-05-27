import uuid
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import Base, Money, Str, UuidPK

if TYPE_CHECKING:
    from app.repositories.models.fulfillment import Fulfillment


class OrderItem(Base):
    __tablename__ = "order_items"

    _id: Mapped[UuidPK] = mapped_column("id")

    _fulfillment_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("fulfillments.id"), nullable=False
    )
    _product_id: Mapped[Str] = mapped_column("product_id", nullable=False)
    _title: Mapped[Str] = mapped_column("title", nullable=False)
    _quantity: Mapped[int] = mapped_column("quantity", nullable=False)
    _unit_price: Mapped[Money] = mapped_column("unit_price", nullable=False)

    _fulfillment: Mapped["Fulfillment"] = relationship("Fulfillment", back_populates="_items")

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: uuid.UUID | None,
        fulfillment_id: uuid.UUID,
        product_id: str,
        title: str,
        quantity: int,
        unit_price: Decimal,
    ) -> None:
        if not product_id:
            raise ValueError("OrderItem product_id cannot be empty")
        if not title:
            raise ValueError("OrderItem title cannot be empty")
        if quantity <= 0:
            raise ValueError("OrderItem quantity must be greater than zero")
        if unit_price <= 0:
            raise ValueError("OrderItem unit_price must be greater than zero")

        self._id = id  # type: ignore[assignment]
        self._fulfillment_id = fulfillment_id
        self._product_id = product_id
        self._title = title
        self._quantity = quantity
        self._unit_price = unit_price

    # ====================== ACCESSING ====================== #

    def id(self) -> uuid.UUID:
        return self._id

    def fulfillment_id(self) -> uuid.UUID:
        return self._fulfillment_id

    def product_id(self) -> str:
        return self._product_id

    def title(self) -> str:
        return self._title

    def quantity(self) -> int:
        return self._quantity

    def unit_price(self) -> Decimal:
        return self._unit_price

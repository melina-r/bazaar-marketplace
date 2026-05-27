import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, Str, UuidPK
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.user import User

if TYPE_CHECKING:
    from app.repositories.models.fulfillment_status_history_record import (
        FulfillmentStatusHistoryRecord,
    )
    from app.repositories.models.order import Order
    from app.repositories.models.order_item import OrderItem


class Fulfillment(Base):
    __tablename__ = "fulfillments"

    _id: Mapped[UuidPK] = mapped_column("id")

    _order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id"), nullable=False)
    _seller_id: Mapped[Str] = mapped_column("seller_id", nullable=False, index=True)
    _status: Mapped[Str] = mapped_column("status", nullable=False)
    _tracking_code: Mapped[Str | None] = mapped_column("tracking_code", nullable=True)

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)
    _updated_at: Mapped[AutoDateTime] = mapped_column("updated_at", nullable=False)

    _order: Mapped["Order"] = relationship("Order", back_populates="_fulfillments")
    _items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem",
        back_populates="_fulfillment",
        cascade="all, delete-orphan",
    )
    _status_history: Mapped[list["FulfillmentStatusHistoryRecord"]] = relationship(
        "FulfillmentStatusHistoryRecord",
        back_populates="_fulfillment",
        order_by="desc(FulfillmentStatusHistoryRecord._created_at)",
        cascade="all, delete-orphan",
    )

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: uuid.UUID | None,
        order_id: uuid.UUID,
        seller_id: str,
        status: FulfillmentStatus,
        tracking_code: str | None = None,
    ) -> None:
        if not seller_id:
            raise ValueError("Fulfillment seller_id cannot be empty")
        if status not in FulfillmentStatus:
            raise ValueError(f"Invalid fulfillment status: {status}")

        self._id = id  # type: ignore[assignment]
        self._order_id = order_id
        self._seller_id = seller_id
        self._status = status
        self._tracking_code = tracking_code
        now = datetime.now()
        self._created_at = now
        self._updated_at = now

    # ====================== ACCESSING ====================== #

    def id(self) -> uuid.UUID:
        return self._id

    def order_id(self) -> uuid.UUID:
        return self._order_id

    def seller_id(self) -> str:
        return self._seller_id

    def status(self) -> FulfillmentStatus:
        return FulfillmentStatus(self._status)

    def tracking_code(self) -> str | None:
        return self._tracking_code

    def created_at(self) -> datetime:
        return self._created_at

    def updated_at(self) -> datetime:
        return self._updated_at

    def order(self) -> "Order":
        return self._order

    def items(self) -> list["OrderItem"]:
        return self._items

    def status_history(self) -> list["FulfillmentStatusHistoryRecord"]:
        return self._status_history

    # ====================== MUTATIONS (cuerpo real en CP-1.2) ====================== #

    def advance_to_preparing(self, seller: User) -> None:
        raise NotImplementedError("Implemented in CP-1.2")

    def advance_to_shipped(self, seller: User, tracking_code: str | None) -> None:
        raise NotImplementedError("Implemented in CP-1.2")

    def confirm_delivery(self, buyer: User) -> None:
        raise NotImplementedError("Implemented in CP-1.2")

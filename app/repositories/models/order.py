from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.exceptions.conflict_error import ConflictError
from app.repositories.models.base_model import AutoDateTime, Base, IntPK, LargeStr, Money, Str
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus

if TYPE_CHECKING:
    from app.repositories.models.fulfillment import Fulfillment
    from app.repositories.models.order_item import OrderItem
    from app.repositories.models.order_status_history_record import OrderStatusHistoryRecord


class Order(Base):
    __tablename__ = "orders"

    _id: Mapped[IntPK] = mapped_column("id")

    _buyer_id: Mapped[Str] = mapped_column("buyer_id", nullable=False, index=True)
    _total_amount: Mapped[Money] = mapped_column("total_amount", nullable=False)
    _status: Mapped[Str] = mapped_column("status", nullable=False)
    _shipping_address: Mapped[LargeStr] = mapped_column("shipping_address", nullable=False)

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)
    _updated_at: Mapped[AutoDateTime] = mapped_column("updated_at", nullable=False)

    _items: Mapped[list[OrderItem]] = relationship(
        "OrderItem",
        back_populates="_order",
        cascade="all, delete-orphan",
    )
    _fulfillments: Mapped[list[Fulfillment]] = relationship(
        "Fulfillment",
        back_populates="_order",
        cascade="all, delete-orphan",
    )
    _status_history: Mapped[list[OrderStatusHistoryRecord]] = relationship(
        "OrderStatusHistoryRecord",
        back_populates="_order",
        order_by="desc(OrderStatusHistoryRecord._created_at)",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index(
            "uniq_buyer_active_order",
            "buyer_id",
            unique=True,
            postgresql_where="status = 'PENDING'",
        ),
    )

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: int | None,
        buyer_id: str,
        total_amount: Decimal,
        status: OrderStatus,
        shipping_address: str,
    ) -> None:
        if not buyer_id:
            raise ValueError("Order buyer_id cannot be empty")
        if total_amount <= 0:
            raise ValueError("Order total_amount must be greater than zero")
        if status not in OrderStatus:
            raise ValueError(f"Invalid order status: {status}")
        if not shipping_address:
            raise ValueError("Order shipping_address cannot be empty")

        self._id = id  # type: ignore[assignment]
        self._buyer_id = buyer_id
        self._total_amount = total_amount
        self._status = status
        self._shipping_address = shipping_address
        now = datetime.now()
        self._created_at = now
        self._updated_at = now

    # ====================== ACCESSING ====================== #

    def id(self) -> int:
        return self._id

    def buyer_id(self) -> str:
        return self._buyer_id

    def total_amount(self) -> Decimal:
        return self._total_amount

    def status(self) -> OrderStatus:
        return OrderStatus(self._status)

    def shipping_address(self) -> str:
        return self._shipping_address

    def created_at(self) -> datetime:
        return self._created_at

    def updated_at(self) -> datetime:
        return self._updated_at

    def items(self) -> list[OrderItem]:
        return self._items

    def fulfillments(self) -> list[Fulfillment]:
        return self._fulfillments

    def status_history(self) -> list[OrderStatusHistoryRecord]:
        return self._status_history

    # ====================== QUERYING ====================== #

    def display_status(self) -> OrderStatus:
        if self.status() == OrderStatus.CONFIRMED and self._all_fulfillments_delivered():
            return OrderStatus.DELIVERED
        return OrderStatus(self._status)

    def _all_fulfillments_delivered(self) -> bool:
        return bool(self._fulfillments) and all(
            f.status() == FulfillmentStatus.DELIVERED for f in self._fulfillments
        )

    # ====================== MANAGING ====================== #

    def advance_to_confirmed(self) -> None:
        if self.status() != OrderStatus.PENDING:
            raise ConflictError(f"Cannot advance to CONFIRMED from {self.status().value}")
        self._append_history(OrderStatus.CONFIRMED, OrderActorType.PAYMENT_SERVICE)
        self._status = OrderStatus.CONFIRMED
        self._updated_at = datetime.now()

    def advance_to_rejected(self, actor_type: OrderActorType) -> None:
        if self.status() != OrderStatus.PENDING:
            raise ConflictError(f"Cannot advance to REJECTED from {self.status().value}")
        self._append_history(OrderStatus.REJECTED, actor_type)
        self._status = OrderStatus.REJECTED
        self._updated_at = datetime.now()

    def advance_to_cancelled(self) -> None:
        if self.status() != OrderStatus.PENDING:
            raise ConflictError(f"Cannot advance to CANCELLED from {self.status().value}")
        self._append_history(OrderStatus.CANCELLED, OrderActorType.SYSTEM_TTL_JOB)
        self._status = OrderStatus.CANCELLED
        self._updated_at = datetime.now()

    def _append_history(self, to_status: OrderStatus, actor_type: OrderActorType) -> None:
        from app.repositories.models.order_status_history_record import OrderStatusHistoryRecord

        self._status_history.append(
            OrderStatusHistoryRecord(
                id=None,
                order_id=self._id,
                from_status=self.status(),
                to_status=to_status,
                actor_type=actor_type,
            )
        )

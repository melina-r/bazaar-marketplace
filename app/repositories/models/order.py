import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, LargeStr, Money, Str, UuidPK
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.order_display_status import OrderDisplayStatus
from app.services.models.order_status import OrderStatus

if TYPE_CHECKING:
    from app.repositories.models.fulfillment import Fulfillment
    from app.repositories.models.order_status_history_record import OrderStatusHistoryRecord


class Order(Base):
    __tablename__ = "orders"

    _id: Mapped[UuidPK] = mapped_column("id")

    _buyer_id: Mapped[Str] = mapped_column("buyer_id", nullable=False, index=True)
    _total_amount: Mapped[Money] = mapped_column("total_amount", nullable=False)
    _status: Mapped[Str] = mapped_column("status", nullable=False)
    _shipping_address: Mapped[LargeStr] = mapped_column("shipping_address", nullable=False)
    _receiver_name: Mapped[Str] = mapped_column("receiver_name", nullable=False)
    _billing_info: Mapped[LargeStr] = mapped_column("billing_info", nullable=False)
    _payment_session_id: Mapped[str | None] = mapped_column(
        "payment_session_id", String(255), nullable=True
    )
    _payment_link: Mapped[str | None] = mapped_column("payment_link", String(1000), nullable=True)

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)
    _updated_at: Mapped[AutoDateTime] = mapped_column("updated_at", nullable=False)

    _fulfillments: Mapped[list["Fulfillment"]] = relationship(
        "Fulfillment",
        back_populates="_order",
        cascade="all, delete-orphan",
    )
    _status_history: Mapped[list["OrderStatusHistoryRecord"]] = relationship(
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
        id: uuid.UUID | None,
        buyer_id: str,
        total_amount: Decimal,
        status: OrderStatus,
        shipping_address: str,
        receiver_name: str,
        billing_info: str,
        payment_session_id: str | None = None,
        payment_link: str | None = None,
    ) -> None:
        if not buyer_id:
            raise ValueError("Order buyer_id cannot be empty")
        if total_amount <= 0:
            raise ValueError("Order total_amount must be greater than zero")
        if status not in OrderStatus:
            raise ValueError(f"Invalid order status: {status}")
        if not shipping_address:
            raise ValueError("Order shipping_address cannot be empty")
        if not receiver_name:
            raise ValueError("Order receiver_name cannot be empty")
        if not billing_info:
            raise ValueError("Order billing_info cannot be empty")

        self._id = id  # type: ignore[assignment]
        self._buyer_id = buyer_id
        self._total_amount = total_amount
        self._status = status
        self._shipping_address = shipping_address
        self._receiver_name = receiver_name
        self._billing_info = billing_info
        self._payment_session_id = payment_session_id
        self._payment_link = payment_link
        now = datetime.now()
        self._created_at = now
        self._updated_at = now

    # ====================== ACCESSING ====================== #

    def id(self) -> uuid.UUID:
        return self._id

    def buyer_id(self) -> str:
        return self._buyer_id

    def total_amount(self) -> Decimal:
        return self._total_amount

    def status(self) -> OrderStatus:
        return OrderStatus(self._status)

    def shipping_address(self) -> str:
        return self._shipping_address

    def receiver_name(self) -> str:
        return self._receiver_name

    def billing_info(self) -> str:
        return self._billing_info

    def payment_session_id(self) -> str | None:
        return self._payment_session_id

    def payment_link(self) -> str | None:
        return self._payment_link

    def created_at(self) -> datetime:
        return self._created_at

    def updated_at(self) -> datetime:
        return self._updated_at

    def fulfillments(self) -> list["Fulfillment"]:
        return self._fulfillments

    def status_history(self) -> list["OrderStatusHistoryRecord"]:
        return self._status_history

    # ====================== DERIVED ====================== #

    def display_status(self) -> OrderDisplayStatus:
        if self.status() == OrderStatus.CONFIRMED and self._all_fulfillments_delivered():
            return OrderDisplayStatus.DELIVERED
        return OrderDisplayStatus(self._status)

    def _all_fulfillments_delivered(self) -> bool:
        return bool(self._fulfillments) and all(
            f.status() == FulfillmentStatus.DELIVERED for f in self._fulfillments
        )

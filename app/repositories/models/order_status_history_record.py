import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, Str, UuidPK
from app.services.models.order_actor_type import OrderActorType
from app.services.models.order_status import OrderStatus

if TYPE_CHECKING:
    from app.repositories.models.order import Order


class OrderStatusHistoryRecord(Base):
    __tablename__ = "order_status_history_records"

    _id: Mapped[UuidPK] = mapped_column("id")

    _order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id"), nullable=False)
    _from_status: Mapped[Str | None] = mapped_column("from_status", nullable=True)
    _to_status: Mapped[Str] = mapped_column("to_status", nullable=False)
    _actor_type: Mapped[Str] = mapped_column("actor_type", nullable=False)
    _actor_id: Mapped[Str | None] = mapped_column("actor_id", nullable=True)
    _reason: Mapped[Str | None] = mapped_column("reason", nullable=True)
    _metadata: Mapped[dict[str, Any] | None] = mapped_column("metadata", JSONB, nullable=True)

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)

    _order: Mapped["Order"] = relationship("Order", back_populates="_status_history")

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: uuid.UUID | None,
        order_id: uuid.UUID,
        from_status: OrderStatus | None,
        to_status: OrderStatus,
        actor_type: OrderActorType,
        actor_id: str | None = None,
        reason: str | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> None:
        if to_status not in OrderStatus:
            raise ValueError(f"Invalid order to_status: {to_status}")
        if from_status is not None and from_status not in OrderStatus:
            raise ValueError(f"Invalid order from_status: {from_status}")
        if actor_type not in OrderActorType:
            raise ValueError(f"Invalid order actor_type: {actor_type}")

        self._id = id  # type: ignore[assignment]
        self._order_id = order_id
        self._from_status = from_status
        self._to_status = to_status
        self._actor_type = actor_type
        self._actor_id = actor_id
        self._reason = reason
        self._metadata = metadata
        self._created_at = datetime.now()

    # ====================== ACCESSING ====================== #

    def id(self) -> uuid.UUID:
        return self._id

    def order_id(self) -> uuid.UUID:
        return self._order_id

    def from_status(self) -> OrderStatus | None:
        return OrderStatus(self._from_status) if self._from_status is not None else None

    def to_status(self) -> OrderStatus:
        return OrderStatus(self._to_status)

    def actor_type(self) -> OrderActorType:
        return OrderActorType(self._actor_type)

    def actor_id(self) -> str | None:
        return self._actor_id

    def reason(self) -> str | None:
        return self._reason

    def metadata_(self) -> dict[str, Any] | None:
        return self._metadata

    def created_at(self) -> datetime:
        return self._created_at

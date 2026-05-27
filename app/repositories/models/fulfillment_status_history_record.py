import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.repositories.models.base_model import AutoDateTime, Base, Str, UuidPK
from app.services.models.fulfillment_actor_type import FulfillmentActorType
from app.services.models.fulfillment_status import FulfillmentStatus

if TYPE_CHECKING:
    from app.repositories.models.fulfillment import Fulfillment


class FulfillmentStatusHistoryRecord(Base):
    __tablename__ = "fulfillment_status_history_records"

    _id: Mapped[UuidPK] = mapped_column("id")

    _fulfillment_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("fulfillments.id"), nullable=False
    )
    _from_status: Mapped[Str | None] = mapped_column("from_status", nullable=True)
    _to_status: Mapped[Str] = mapped_column("to_status", nullable=False)
    _actor_type: Mapped[Str] = mapped_column("actor_type", nullable=False)
    _actor_id: Mapped[Str] = mapped_column("actor_id", nullable=False)
    _metadata: Mapped[dict[str, Any] | None] = mapped_column("metadata", JSONB, nullable=True)

    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)

    _fulfillment: Mapped["Fulfillment"] = relationship(
        "Fulfillment", back_populates="_status_history"
    )

    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        id: uuid.UUID | None,
        fulfillment_id: uuid.UUID,
        from_status: FulfillmentStatus | None,
        to_status: FulfillmentStatus,
        actor_type: FulfillmentActorType,
        actor_id: str,
        metadata: dict[str, Any] | None = None,
    ) -> None:
        if to_status not in FulfillmentStatus:
            raise ValueError(f"Invalid fulfillment to_status: {to_status}")
        if from_status is not None and from_status not in FulfillmentStatus:
            raise ValueError(f"Invalid fulfillment from_status: {from_status}")
        if actor_type not in FulfillmentActorType:
            raise ValueError(f"Invalid fulfillment actor_type: {actor_type}")
        if not actor_id:
            raise ValueError("FulfillmentStatusHistoryRecord actor_id cannot be empty")

        self._id = id  # type: ignore[assignment]
        self._fulfillment_id = fulfillment_id
        self._from_status = from_status
        self._to_status = to_status
        self._actor_type = actor_type
        self._actor_id = actor_id
        self._metadata = metadata
        self._created_at = datetime.now()

    # ====================== ACCESSING ====================== #

    def id(self) -> uuid.UUID:
        return self._id

    def fulfillment_id(self) -> uuid.UUID:
        return self._fulfillment_id

    def from_status(self) -> FulfillmentStatus | None:
        return FulfillmentStatus(self._from_status) if self._from_status is not None else None

    def to_status(self) -> FulfillmentStatus:
        return FulfillmentStatus(self._to_status)

    def actor_type(self) -> FulfillmentActorType:
        return FulfillmentActorType(self._actor_type)

    def actor_id(self) -> str:
        return self._actor_id

    def metadata_(self) -> dict[str, Any] | None:
        return self._metadata

    def created_at(self) -> datetime:
        return self._created_at

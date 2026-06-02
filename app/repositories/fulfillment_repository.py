from sqlalchemy.orm import Session, selectinload

from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.fulfillment_status_history_record import (
    FulfillmentStatusHistoryRecord,
)
from app.repositories.models.order import Order


class FulfillmentRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def save(self, fulfillment: Fulfillment) -> Fulfillment:
        self._db.add(fulfillment)
        self._db.commit()
        return fulfillment

    def get_by_id(self, fulfillment_id: int) -> Fulfillment | None:
        return (
            self._db.query(Fulfillment)
            .options(
                selectinload(Fulfillment._order).selectinload(Order._items),
                selectinload(Fulfillment._status_history),
            )
            .filter(Fulfillment._id == fulfillment_id)
            .first()
        )

    def list_fulfillment_history_by_order_id(
        self, order_id: int
    ) -> list[FulfillmentStatusHistoryRecord]:
        return (
            self._db.query(FulfillmentStatusHistoryRecord)
            .join(
                Fulfillment,
                FulfillmentStatusHistoryRecord._fulfillment_id == Fulfillment._id,
            )
            .filter(Fulfillment._order_id == order_id)
            .order_by(FulfillmentStatusHistoryRecord._created_at.asc())
            .all()
        )

from sqlalchemy.orm import Session, selectinload

from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.fulfillment_status_history_record import (
    FulfillmentStatusHistoryRecord,
)
from app.repositories.models.order import Order
from app.services.models.fulfillment_status import FulfillmentStatus


class FulfillmentRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def save(self, fulfillment: Fulfillment) -> Fulfillment:
        self._db.add(fulfillment)
        self._db.commit()
        return fulfillment

    def get_by_id(self, fulfillment_id: int) -> Fulfillment:
        fulfillment = (
            self._db.query(Fulfillment)
            .options(
                selectinload(Fulfillment._order).selectinload(Order._items),
                selectinload(Fulfillment._status_history),
            )
            .filter(Fulfillment._id == fulfillment_id)
            .first()
        )
        if fulfillment is None:
            raise NotFoundError(f"Fulfillment {fulfillment_id} not found")
        return fulfillment

    def list_by_seller_id(
        self,
        seller_id: str,
        status: FulfillmentStatus | None,
        limit: int,
        offset: int,
    ) -> tuple[list[Fulfillment], int]:
        query = (
            self._db.query(Fulfillment)
            .options(
                selectinload(Fulfillment._order).selectinload(Order._items),
                selectinload(Fulfillment._status_history),
            )
            .filter(Fulfillment._seller_id == seller_id)
        )
        if status is not None:
            query = query.filter(Fulfillment._status == status)
        total = query.count()
        fulfillments = (
            query.order_by(Fulfillment._created_at.desc()).limit(limit).offset(offset).all()
        )
        return fulfillments, total

    def count_delivered_by_seller_id(self, seller_id: str) -> int:
        return (
            self._db.query(Fulfillment)
            .filter(
                Fulfillment._seller_id == seller_id,
                Fulfillment._status == FulfillmentStatus.DELIVERED,
            )
            .count()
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

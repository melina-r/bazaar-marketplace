from sqlalchemy.orm import Session, selectinload

from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.repositories.models.order_status_history_record import OrderStatusHistoryRecord
from app.services.models.order_status import OrderStatus


class OrderRepository:
    _ACTIVE_SAGA_STATUSES = [
        OrderStatus.INITIATED,
        OrderStatus.STOCK_LOCK_PENDING,
        OrderStatus.STOCK_LOCKED,
        OrderStatus.PAYMENT_LINK_PENDING,
        OrderStatus.PENDING,
    ]

    def __init__(self, db: Session) -> None:
        self._db = db

    def save(self, order: Order) -> Order:
        self._db.add(order)
        self._db.flush()
        return order

    def save_item(self, item: OrderItem) -> OrderItem:
        self._db.add(item)
        self._db.flush()
        return item

    def get_by_id(self, order_id: int) -> Order | None:
        return (
            self._db.query(Order)
            .options(
                selectinload(Order._items),
                selectinload(Order._fulfillments),
                selectinload(Order._status_history),
            )
            .filter(Order._id == order_id)
            .first()
        )

    def save_status_history_record(
        self, record: OrderStatusHistoryRecord
    ) -> OrderStatusHistoryRecord:
        self._db.add(record)
        self._db.flush()
        return record

    def get_active_by_buyer(self, buyer_id: str) -> Order | None:
        return (
            self._db.query(Order)
            .options(selectinload(Order._items))
            .filter(
                Order._buyer_id == buyer_id,
                Order._status.in_(self._ACTIVE_SAGA_STATUSES),
            )
            .first()
        )

    def list_by_buyer(
        self,
        buyer_id: str,
        status: OrderStatus | None,
        limit: int,
        offset: int,
    ) -> tuple[list[Order], int]:
        query = self._db.query(Order).filter(Order._buyer_id == buyer_id)
        if status is not None:
            query = query.filter(Order._status == status)
        total = query.count()
        orders = query.order_by(Order._created_at.desc()).limit(limit).offset(offset).all()
        return orders, total

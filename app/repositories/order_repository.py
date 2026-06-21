from datetime import datetime
from decimal import Decimal

from sqlalchemy import ColumnElement, String, and_, cast, exists, not_
from sqlalchemy.orm import Session, selectinload

from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.models.order_item import OrderItem
from app.repositories.models.order_status_history_record import OrderStatusHistoryRecord
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.metrics_interval import MetricsInterval
from app.services.models.order_metrics_result import OrderMetricsResult
from app.services.models.order_status import OrderStatus
from app.services.models.product_sales_entry import ProductSalesEntry


class OrderRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def save(self, order: Order) -> Order:
        self._db.add(order)
        self._db.commit()
        return order

    def save_item(self, item: OrderItem) -> OrderItem:
        self._db.add(item)
        self._db.commit()
        return item

    def get_by_id(self, order_id: int) -> Order:
        order = (
            self._db.query(Order)
            .options(
                selectinload(Order._items),
                selectinload(Order._fulfillments),
                selectinload(Order._status_history),
            )
            .filter(Order._id == order_id)
            .first()
        )
        if order is None:
            raise NotFoundError(f"Order {order_id} not found")
        return order

    def save_status_history_record(
        self, record: OrderStatusHistoryRecord
    ) -> OrderStatusHistoryRecord:
        self._db.add(record)
        self._db.flush()
        return record

    def count_active_by_buyer(self, buyer_id: str) -> int:
        return (
            self._db.query(Order)
            .filter(
                Order._buyer_id == buyer_id,
                Order._status == OrderStatus.PENDING,
            )
            .count()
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
            query = query.filter(self._clause_for_status(status))
        total = query.count()
        orders = (
            query.options(selectinload(Order._fulfillments))
            .order_by(Order._created_at.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )
        return orders, total

    def list_all(
        self,
        status: OrderStatus | None,
        limit: int,
        offset: int,
        order_id: str | None = None,
    ) -> tuple[list[Order], int]:
        query = self._db.query(Order)
        if status is not None:
            query = query.filter(self._clause_for_status(status))
        if order_id is not None:
            query = query.filter(cast(Order._id, String).contains(order_id))
        total = query.count()
        orders = (
            query.options(
                selectinload(Order._items),
                selectinload(Order._fulfillments),
            )
            .order_by(Order._created_at.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )
        return orders, total

    # ====================== QUERYING - METRICS ====================== #

    def get_order_metrics(
        self,
        start_date: datetime,
        end_date: datetime,
        interval: MetricsInterval,
    ) -> OrderMetricsResult:
        rows = (
            self._db.query(Order._status, Order._created_at, Order._total_amount)
            .filter(Order._created_at >= start_date, Order._created_at <= end_date)
            .all()
        )

        orders_by_status: dict[str, int] = {}
        orders_by_interval: dict[str, int] = {}
        amount_transacted_by_interval: dict[str, Decimal] = {}
        for status, created_at, total_amount in rows:
            status_key = str(status)
            orders_by_status[status_key] = orders_by_status.get(status_key, 0) + 1
            interval_key = self._interval_key_for(created_at, interval)
            orders_by_interval[interval_key] = orders_by_interval.get(interval_key, 0) + 1
            amount_transacted_by_interval[interval_key] = amount_transacted_by_interval.get(
                interval_key, Decimal("0")
            ) + Decimal(str(total_amount))

        return OrderMetricsResult(
            total_orders_overall=len(rows),
            orders_by_status=orders_by_status,
            orders_by_interval=orders_by_interval,
            amount_transacted_by_interval=amount_transacted_by_interval,
        )

    def get_top_selling_products(
        self,
        start_date: datetime,
        end_date: datetime,
        limit: int,
        offset: int,
    ) -> tuple[list[ProductSalesEntry], int]:
        rows = (
            self._db.query(OrderItem._product_id, OrderItem._title, OrderItem._quantity)
            .join(Order, Order._id == OrderItem._order_id)
            .filter(
                Order._status == OrderStatus.CONFIRMED,
                Order._created_at >= start_date,
                Order._created_at <= end_date,
            )
            .all()
        )

        title_by_product: dict[str, str] = {}
        units_sold_by_product: dict[str, int] = {}
        for product_id, title, quantity in rows:
            title_by_product[product_id] = title
            units_sold_by_product[product_id] = units_sold_by_product.get(product_id, 0) + quantity

        ranking = sorted(
            (
                ProductSalesEntry(
                    product_id=product_id,
                    title=title_by_product[product_id],
                    units_sold=units_sold,
                )
                for product_id, units_sold in units_sold_by_product.items()
            ),
            key=lambda entry: entry.units_sold(),
            reverse=True,
        )

        return ranking[offset : offset + limit], len(ranking)

    def _interval_key_for(self, moment: datetime, interval: MetricsInterval) -> str:
        if interval == MetricsInterval.DAILY:
            return moment.strftime("%Y-%m-%d")
        if interval == MetricsInterval.WEEKLY:
            return moment.strftime("%Y-W%W")
        if interval == MetricsInterval.MONTHLY:
            return moment.strftime("%Y-%m")
        if interval == MetricsInterval.YEARLY:
            return moment.strftime("%Y")
        raise ValueError(f"Invalid interval: {interval}")

    def _all_fulfillments_delivered_clause(self) -> ColumnElement[bool]:
        has_fulfillments = exists().where(Fulfillment._order_id == Order._id)
        has_undelivered = exists().where(
            Fulfillment._order_id == Order._id,
            Fulfillment._status != FulfillmentStatus.DELIVERED,
        )
        return and_(has_fulfillments, not_(has_undelivered))

    def _clause_for_status(self, status: OrderStatus) -> ColumnElement[bool]:
        if status == OrderStatus.DELIVERED:
            return and_(
                Order._status == OrderStatus.CONFIRMED, self._all_fulfillments_delivered_clause()
            )
        if status == OrderStatus.CONFIRMED:
            return and_(
                Order._status == OrderStatus.CONFIRMED,
                not_(self._all_fulfillments_delivered_clause()),
            )
        return Order._status == status

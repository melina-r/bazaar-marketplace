from sqlalchemy.orm import Session

from app.clients.notifications_client import NotificationsClient
from app.exceptions.permissions_error import PermissionsError
from app.repositories.fulfillment_repository import FulfillmentRepository
from app.repositories.models.fulfillment import Fulfillment
from app.repositories.models.order import Order
from app.repositories.order_repository import OrderRepository
from app.services.models.fulfillment_status import FulfillmentStatus
from app.services.models.history_event import HistoryEvent
from app.services.models.user import User


class FulfillmentService:
    # ====================== INITIALIZE ====================== #

    def __init__(
        self,
        db_session: Session,
        notifications_client: NotificationsClient,
    ) -> None:
        self._fulfillment_repo = FulfillmentRepository(db_session)
        self._order_repo = OrderRepository(db_session)
        self._notifications_client = notifications_client

    # ====================== QUERYING ====================== #

    def list_my_sales(
        self,
        seller_id: str,
        status: FulfillmentStatus | None,
        page: int,
        page_size: int,
    ) -> tuple[list[Fulfillment], int]:
        limit = page_size
        offset = (page - 1) * page_size
        return self._fulfillment_repo.list_by_seller_id(seller_id, status, limit, offset)

    def count_transactions_by_seller(self, seller_id: str) -> int:
        # Transacciones reales = ventas efectivamente entregadas. Un pago confirmado
        # que luego se cancela/reembolsa no cuenta, por eso filtramos por DELIVERED.
        return self._fulfillment_repo.count_delivered_by_seller_id(seller_id)

    def get_fulfillment(self, fulfillment_id: int, seller_id: str) -> Fulfillment:
        fulfillment = self._fulfillment_repo.get_by_id(fulfillment_id)
        if fulfillment.seller_id() != seller_id:
            raise PermissionsError(
                f"Fulfillment {fulfillment_id} does not belong to seller {seller_id}"
            )
        return fulfillment

    def get_order_history(self, order_id: int, buyer: User) -> list[HistoryEvent]:
        order = self._order_repo.get_by_id(order_id)
        if order.buyer_id() != buyer.profile_id():
            raise PermissionsError(
                f"Order {order_id} does not belong to buyer {buyer.profile_id()}"
            )
        return self._build_order_history_events(order)

    def admin_get_order_history(self, user: User, order_id: int) -> list[HistoryEvent]:
        if not user.is_admin():
            raise PermissionsError("Admin role required")
        order = self._order_repo.get_by_id(order_id)
        return self._build_order_history_events(order)

    # ====================== MANAGING ====================== #

    def create_fulfillment_for_seller(self, order_id: int, seller_id: str) -> Fulfillment:
        return self._fulfillment_repo.save(
            Fulfillment(
                id=None,
                order_id=order_id,
                seller_id=seller_id,
                status=FulfillmentStatus.CONFIRMED,
            )
        )

    def prepare(self, fulfillment_id: int, seller: User) -> Fulfillment:
        fulfillment = self._fulfillment_repo.get_by_id(fulfillment_id)
        if fulfillment.seller_id() != seller.profile_id():
            raise PermissionsError(
                f"Fulfillment {fulfillment_id} does not belong to seller {seller.profile_id()}"
            )
        fulfillment.advance_to_preparing(seller)
        self._fulfillment_repo.save(fulfillment)
        self._notify_buyer(fulfillment, tag="PREPARING")
        return fulfillment

    def ship(self, fulfillment_id: int, seller: User, tracking_code: str | None) -> Fulfillment:
        fulfillment = self._fulfillment_repo.get_by_id(fulfillment_id)
        if fulfillment.seller_id() != seller.profile_id():
            raise PermissionsError(
                f"Fulfillment {fulfillment_id} does not belong to seller {seller.profile_id()}"
            )
        fulfillment.advance_to_shipped(seller, tracking_code)
        self._fulfillment_repo.save(fulfillment)
        self._notify_buyer(fulfillment, tag="SHIPPED")
        return fulfillment

    def confirm_delivery(self, fulfillment_id: int, buyer: User) -> Fulfillment:
        fulfillment = self._fulfillment_repo.get_by_id(fulfillment_id)
        fulfillment.confirm_delivery(buyer)
        self._fulfillment_repo.save(fulfillment)
        return fulfillment

    # ====================== PRIVATE ====================== #

    def _notify_buyer(self, fulfillment: Fulfillment, tag: str) -> None:
        order = self._order_repo.get_by_id(fulfillment.order_id())
        self._notifications_client.send_order_notification(
            order_id=fulfillment.order_id(),
            profile_id=order.buyer_id(),
            tag=tag,
        )

    def _build_order_history_events(self, order: Order) -> list[HistoryEvent]:
        order_events = [
            HistoryEvent(
                level="order",
                from_status=record.from_status() if record.from_status() else None,
                to_status=record.to_status(),
                actor_type=record.actor_type(),
                actor_id=record.actor_id(),
                created_at=record.created_at(),
            )
            for record in order.status_history()
        ]

        fulfillment_records = self._fulfillment_repo.list_fulfillment_history_by_order_id(
            order.id()
        )
        fulfillment_events = [
            HistoryEvent(
                level="fulfillment",
                from_status=record.from_status() if record.from_status() else None,
                to_status=record.to_status(),
                actor_type=record.actor_type(),
                actor_id=record.actor_id(),
                created_at=record.created_at(),
            )
            for record in fulfillment_records
        ]

        all_events = order_events + fulfillment_events
        all_events.sort(key=lambda event: event.created_at, reverse=True)
        return all_events

from datetime import datetime

from sqlalchemy.orm import Session

from app.repositories.models.payment import Payment
from app.services.models.payment_status import PaymentStatus


class PaymentRepository:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    def find_by_stripe_session_id(self, stripe_session_id: str) -> Payment | None:
        return (
            self._db_session.query(Payment)
            .filter(Payment.stripe_session_id == stripe_session_id)
            .first()
        )

    def find_by_stripe_data(self, stripe_session_id: str, order_id: str) -> Payment | None:
        return (
            self._db_session.query(Payment)
            .filter(
                Payment.stripe_session_id == stripe_session_id,
                Payment.order_id == order_id,
            )
            .first()
        )

    def update_status(self, payment: Payment, new_status: PaymentStatus) -> Payment:
        payment.status = new_status
        payment.updated_at = datetime.now()
        self._db_session.commit()
        self._db_session.refresh(payment)
        return payment

    def find_pending_by_order_id(self, order_id: str) -> Payment | None:
        return (
            self._db_session.query(Payment)
            .filter(Payment.order_id == order_id, Payment.status == PaymentStatus.PENDING)
            .first()
        )

    def exists_succeeded(self, order_id: str) -> bool:
        return (
            self._db_session.query(Payment)
            .filter(Payment.order_id == order_id, Payment.status == PaymentStatus.SUCCEEDED)
            .first()
        ) is not None

    def create(self, payment: Payment) -> Payment:
        self._db_session.add(payment)
        self._db_session.commit()
        self._db_session.refresh(payment)
        return payment

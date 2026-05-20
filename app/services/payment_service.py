from sqlalchemy.orm import Session

from app.repositories.models.payment import Payment
from app.repositories.payment_repository import PaymentRepository

class PaymentService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._payment_repository = PaymentRepository(db_session)

    # ====================== MANAGING ====================== #

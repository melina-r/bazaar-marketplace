from sqlalchemy.orm import Session

from app.repositories.models.payment import Payment


class PaymentRepository:

    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    


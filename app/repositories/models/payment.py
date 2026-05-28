from sqlalchemy import Index, text
from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK, Str, SmallStr, TextStr


class Payment(Base):
    __tablename__ = "payments"
    __table_args__ = (
        Index(
            "uq_payments_order_id_pending",
            "order_id",
            unique=True,
            postgresql_where=text("status = 'pending'"),
        ),
    )

    id: Mapped[IntPK]
    order_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    amount: Mapped[int] = mapped_column(nullable=False)
    currency: Mapped[SmallStr] = mapped_column(nullable=False)
    status: Mapped[SmallStr] = mapped_column(nullable=False)
    stripe_session_id: Mapped[Str] = mapped_column(nullable=False)
    checkout_url: Mapped[TextStr] = mapped_column(nullable=False)
    description: Mapped[Str] = mapped_column(nullable=True)
    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

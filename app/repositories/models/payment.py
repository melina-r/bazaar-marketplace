from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK, Str, SmallStr


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[IntPK]

    buyer_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    seller_id: Mapped[Str] = mapped_column(nullable=False, index=True)
    amount: Mapped[float] = mapped_column(nullable=False)
    currency: Mapped[SmallStr] = mapped_column(nullable=False)
    status: Mapped[SmallStr] = mapped_column(nullable=False)
    description: Mapped[Str]
    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

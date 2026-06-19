from sqlalchemy import BigInteger, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK


class DeviceToken(Base):
    __tablename__ = "device_tokens"
    __table_args__ = (Index("ix_device_tokens_profile_id", "profile_id"),)

    id: Mapped[IntPK]
    profile_id: Mapped[int] = mapped_column(BigInteger(), nullable=False)
    push_token: Mapped[str] = mapped_column(String(500), unique=True, nullable=False)
    created_at: Mapped[AutoDateTime]

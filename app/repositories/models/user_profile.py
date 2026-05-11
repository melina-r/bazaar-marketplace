from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK, Str


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[IntPK]

    user_id: Mapped[Str] = mapped_column(unique=True, nullable=False, index=True)
    username: Mapped[Str] = mapped_column(unique=True, nullable=False)
    email: Mapped[Str] = mapped_column(unique=True, nullable=False)
    first_name: Mapped[Str]
    last_name: Mapped[Str]
    image_uri: Mapped[Str]
    dni: Mapped[Str]
    location: Mapped[Str]

    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

from sqlalchemy.orm import Mapped

from app.bdd.repositories.models.base_model import AutoDateTime, Base, IntPK, Str


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[IntPK]

    username: Mapped[Str]
    first_name: Mapped[Str]
    last_name: Mapped[Str]
    image_uri: Mapped[Str]
    dni: Mapped[Str]
    location: Mapped[Str]
    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

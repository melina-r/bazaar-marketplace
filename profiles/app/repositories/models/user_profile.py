from datetime import UTC, datetime

from sqlalchemy.orm import Mapped, mapped_column

from app.repositories.models.base_model import AutoDateTime, Base, IntPK, LargeStr, Str
from app.services.models.update_user_profile_data import UpdateUserProfileData
from app.services.models.user_profile_status import UserProfileStatus


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[IntPK]

    user_id: Mapped[Str] = mapped_column(unique=True, nullable=False, index=True)
    username: Mapped[Str] = mapped_column(unique=True, nullable=False)
    email: Mapped[Str]
    first_name: Mapped[Str]
    last_name: Mapped[Str]
    image_uri: Mapped[Str]
    dni: Mapped[Str]
    location: Mapped[Str]
    description: Mapped[LargeStr]
    status: Mapped[Str]

    created_at: Mapped[AutoDateTime]
    updated_at: Mapped[AutoDateTime]

    # ====================== SYNC ====================== #

    def syncronize_with(self, update_data: UpdateUserProfileData) -> None:
        self.username = update_data.username() or self.username
        self.email = update_data.email() or self.email
        self.first_name = update_data.first_name() or self.first_name
        self.last_name = update_data.last_name() or self.last_name
        self.image_uri = update_data.image_uri() or self.image_uri
        self.dni = update_data.dni() or self.dni
        self.location = update_data.location() or self.location
        self.description = update_data.description() or self.description
        self.updated_at = datetime.now(UTC)

    # ====================== BLOCK ====================== #

    def block(self) -> None:
        self.status = UserProfileStatus.BLOCKED
        self.updated_at = datetime.now(UTC)

    def activate(self) -> None:
        self.status = UserProfileStatus.ACTIVE
        self.updated_at = datetime.now(UTC)

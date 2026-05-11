from datetime import datetime
from typing import NamedTuple

from sqlalchemy.orm import Session

from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.user_profile import UserProfile
from app.services.models.create_user_profile_data import CreateUserProfileData
from app.services.models.update_user_profile_data import UpdateUserProfileData
from app.services.models.user import User


class AdminUserProfilesPage(NamedTuple):
    profiles: list[UserProfile]
    total_count: int


class UserProfileRepository:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    # ====================== PRIVATE - DROP ALL ====================== #

    def drop_all(self) -> None:
        self._db_session.query(UserProfile).delete()
        self._db_session.commit()

    # ====================== MANAGING ====================== #

    def create_user_profile(
        self,
        user: User,
        user_profile_data: CreateUserProfileData,
    ) -> UserProfile:
        user_profile = UserProfile(
            user_id=user.user_id(),
            username=user_profile_data.username(),
            email=user_profile_data.email(),
            first_name=user_profile_data.first_name(),
            last_name=user_profile_data.last_name(),
            image_uri=user_profile_data.image_uri(),
            dni=user_profile_data.dni(),
            location=user_profile_data.location(),
        )

        try:
            self._db_session.add(user_profile)
            self._db_session.commit()
            self._db_session.refresh(user_profile)
        except Exception as exception:
            self._db_session.rollback()
            raise ConflictError(
                f"User profile for user_id '{user.user_id()}' already exists"
            ) from exception

        return user_profile

    def update_user_profile(
        self,
        user: User,
        user_profile_id: int,
        user_profile_data: UpdateUserProfileData,
    ) -> UserProfile:
        user_profile = self.get_user_profile_by_user_profile_id(user, user_profile_id)

        user_profile.username = user_profile_data.username() or user_profile.username
        user_profile.email = user_profile_data.email() or user_profile.email
        user_profile.first_name = user_profile_data.first_name() or user_profile.first_name
        user_profile.last_name = user_profile_data.last_name() or user_profile.last_name
        user_profile.image_uri = user_profile_data.image_uri() or user_profile.image_uri
        user_profile.dni = user_profile_data.dni() or user_profile.dni
        user_profile.location = user_profile_data.location() or user_profile.location
        user_profile.updated_at = datetime.now()

        self._db_session.commit()
        self._db_session.refresh(user_profile)

        return user_profile

    # ====================== QUERYING ====================== #

    def get_user_profile_by_user_profile_id(
        self,
        user: User,
        user_profile_id: int,
    ) -> UserProfile:
        user_profile = (
            self._db_session.query(UserProfile)
            .filter(UserProfile.id == user_profile_id, UserProfile.user_id == user.user_id())
            .first()
        )
        if user_profile is None:
            raise NotFoundError(f"User profile '{user_profile_id}' not found")
        return user_profile

    def get_user_profile_by_user(self, user: User) -> UserProfile:
        user_profile = (
            self._db_session.query(UserProfile)
            .filter(UserProfile.user_id == user.user_id())
            .first()
        )
        if user_profile is None:
            raise NotFoundError(f"User profile with user_id '{user.user_id()}' not found")
        return user_profile

    # ====================== QUERYING - ADMIN ====================== #

    def admin_get_user_profiles(
        self, user: User, page: int, page_size: int
    ) -> AdminUserProfilesPage:
        total_count = self._db_session.query(UserProfile).count()
        offset = (page - 1) * page_size
        profiles = (
            self._db_session.query(UserProfile)
            .order_by(UserProfile.created_at.desc())
            .offset(offset)
            .limit(page_size)
            .all()
        )
        return AdminUserProfilesPage(profiles=profiles, total_count=total_count)

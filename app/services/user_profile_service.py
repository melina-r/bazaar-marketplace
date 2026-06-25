from datetime import datetime

from sqlalchemy.orm import Session

from app.exceptions.domain_error import DomainError
from app.exceptions.permissions_error import PermissionsError
from app.repositories.models.user_profile import UserProfile
from app.repositories.user_profile_repository import AdminUserProfilesPage, UserProfileRepository
from app.services.models.create_user_profile_data import CreateUserProfileData
from app.services.models.metrics_interval import MetricsInterval
from app.services.models.update_user_profile_data import UpdateUserProfileData
from app.services.models.user import User
from app.services.models.user_metrics_result import UserMetricsResult
from app.services.models.user_role import UserRole


class UserProfileService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._user_profile_repository = UserProfileRepository(db_session)

    # ====================== PRIVATE - DROP ALL ====================== #

    def drop_all(self) -> None:
        self._user_profile_repository.drop_all()

    # ====================== MANAGING ====================== #

    def create_user_profile(
        self,
        user: User,
        user_profile_data: CreateUserProfileData,
    ) -> UserProfile:
        return self._user_profile_repository.create_user_profile(
            user,
            user_profile_data,
        )

    def update_user_profile(
        self,
        user: User,
        user_profile_id: int,
        user_profile_data: UpdateUserProfileData,
    ) -> UserProfile:
        user_profile = self._user_profile_repository.get_user_profile_by_user_profile_id(
            user,
            user_profile_id,
        )
        if user_profile.user_id != user.user_id():
            raise PermissionsError(f"Not allowed to update user profile '{user_profile_id}'")

        return self._user_profile_repository.update_user_profile(
            user,
            user_profile,
            user_profile_data,
        )

    # ====================== MANAGING - ADMIN ====================== #

    def admin_block_user_profile(self, user: User, user_profile_id: int) -> UserProfile:
        if not user.is_admin():
            raise PermissionsError("Admin role required")

        user_profile = self._user_profile_repository.get_user_profile_by_user_profile_id(
            user,
            user_profile_id,
        )

        if user.user_id() == user_profile.user_id:
            raise PermissionsError("Admins cannot block their own user profile")

        return self._user_profile_repository.admin_block_user_profile(
            user,
            user_profile,
        )

    def admin_activate_user_profile(self, user: User, user_profile_id: int) -> UserProfile:
        if not user.is_admin():
            raise PermissionsError("Admin role required")

        user_profile = self._user_profile_repository.get_user_profile_by_user_profile_id(
            user,
            user_profile_id,
        )

        return self._user_profile_repository.admin_activate_user_profile(
            user,
            user_profile,
        )

    # ====================== QUERYING ====================== #

    def get_user_profile_by_user_profile_id(
        self,
        user: User,
        user_profile_id: int,
    ) -> UserProfile:
        return self._user_profile_repository.get_user_profile_by_user_profile_id(
            user,
            user_profile_id,
        )

    def get_user_profile_by_user_id(self, user: User) -> UserProfile:
        return self._user_profile_repository.get_user_profile_by_user(user)

    def get_username(self, profile_id: int) -> str:
        return self._user_profile_repository.get_username(profile_id)

    # ====================== QUERYING - ADMIN ====================== #

    def admin_get_user_profiles(
        self,
        user: User,
        page: int,
        page_size: int,
        optional_name_or_email: str | None,
    ) -> AdminUserProfilesPage:
        if not user.is_admin():
            raise PermissionsError("Admin role required")

        return self._user_profile_repository.admin_get_user_profiles(
            user,
            page,
            page_size,
            optional_name_or_email,
        )

    # ====================== QUERYING - METRICS ====================== #

    def get_user_metrics(
        self,
        user: User,
        start_date: datetime,
        end_date: datetime,
        interval: MetricsInterval,
    ) -> UserMetricsResult:
        if user.role() != UserRole.ADMIN:
            raise PermissionsError("Admin role required")
        if end_date < start_date:
            raise DomainError("End date must be greater than or equal to start date")

        return self._user_profile_repository.get_user_metrics(
            user,
            start_date,
            end_date,
            interval,
        )

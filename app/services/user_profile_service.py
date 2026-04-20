from sqlalchemy.orm import Session

from app.repositories.models.user_profile import UserProfile
from app.repositories.user_profile_repository import UserProfileRepository
from app.services.models.create_user_profile_data import CreateUserProfileData
from app.services.models.update_user_profile_data import UpdateUserProfileData


class UserProfileService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._user_profile_repository = UserProfileRepository(db_session)

    # ====================== MANAGING ====================== #

    def create_user_profile(
        self,
        user_id: str,
        user_profile_data: CreateUserProfileData,
    ) -> UserProfile:
        return self._user_profile_repository.create_user_profile(
            user_id,
            user_profile_data,
        )

    def update_user_profile(
        self,
        user_id: str,
        user_profile_id: int,
        user_profile_data: UpdateUserProfileData,
    ) -> UserProfile:
        return self._user_profile_repository.update_user_profile(
            user_id,
            user_profile_id,
            user_profile_data,
        )

    # ====================== QUERYING ====================== #

    def get_user_profile_by_user_profile_id(
        self,
        user_id: str,
        user_profile_id: int,
    ) -> UserProfile:
        return self._user_profile_repository.get_user_profile_by_user_profile_id(
            user_id,
            user_profile_id,
        )

    def get_user_profile_by_user_id(self, user_id: str) -> UserProfile:
        return self._user_profile_repository.get_user_profile_by_user_id(user_id)

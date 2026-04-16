from sqlalchemy.orm import Session

from app.bdd.repositories.models.user_profile import UserProfile
from app.bdd.repositories.user_profile_repository import UserProfileRepository
from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError
from app.models.create_user_profile_data import CreateUserProfileData


class UserProfileService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._user_profile_repository = UserProfileRepository(db_session)

    # ====================== MANAGING ====================== #

    def create_user_profile(self, user_profile_data: CreateUserProfileData) -> UserProfile:
        existing = self._user_profile_repository.get_user_profile_by_auth_user_id(
            user_profile_data.auth_user_id()
        )
        if existing is not None:
            raise ConflictError(
                f"User profile already exists for auth user id {user_profile_data.auth_user_id()}"
            )
        return self._user_profile_repository.create_user_profile(user_profile_data)

    # ====================== QUERYING ====================== #

    def get_user_profile(self, user_profile_id: int) -> UserProfile:
        optional_user_profile = self._user_profile_repository.get_user_profile(user_profile_id)
        if optional_user_profile is None:
            raise NotFoundError(f"User profile {user_profile_id} not found")
        return optional_user_profile

    def get_user_profile_by_auth_user_id(self, auth_user_id: str) -> UserProfile:
        optional_user_profile = self._user_profile_repository.get_user_profile_by_auth_user_id(
            auth_user_id
        )
        if optional_user_profile is None:
            raise NotFoundError(f"User profile not found for auth user id {auth_user_id}")
        return optional_user_profile

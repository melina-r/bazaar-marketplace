from sqlalchemy.orm import Session

from app.bdd.repositories.models.user_profile import UserProfile
from app.bdd.repositories.user_profile_repository import UserProfileRepository
from app.models.create_user_profile_data import CreateUserProfileData


class UserProfileService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._user_profile_repository = UserProfileRepository(db_session)

    # ====================== MANAGING ====================== #

    def create_user_profile(self, user_profile_data: CreateUserProfileData) -> UserProfile:
        return self._user_profile_repository.create_user_profile(user_profile_data)

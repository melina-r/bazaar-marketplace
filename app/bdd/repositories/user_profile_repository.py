from sqlalchemy.orm import Session

from app.bdd.repositories.models.user_profile import UserProfile
from app.models.create_user_profile_data import CreateUserProfileData


class UserProfileRepository:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    def create_user_profile(self, user_profile_data: CreateUserProfileData) -> UserProfile:
        user_profile = UserProfile(
            username=user_profile_data.username(),
            first_name=user_profile_data.first_name(),
            last_name=user_profile_data.last_name(),
            image_uri=user_profile_data.image_uri(),
            dni=user_profile_data.dni(),
            location=user_profile_data.location(),
        )
        self._db_session.add(user_profile)
        self._db_session.commit()
        self._db_session.refresh(user_profile)
        return user_profile

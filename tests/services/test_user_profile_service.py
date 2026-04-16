from collections.abc import Generator

import pytest
from sqlalchemy.orm import Session

from app.models.create_user_profile_data import CreateUserProfileData
from app.services.user_profile_service import UserProfileService


class TestUserProfileService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self.db_session = db_session
        self._user_profile_service = UserProfileService(db_session=self.db_session)

        yield

    # ====================== ACCESSING ====================== #

    def _create_user_profile_data(self) -> CreateUserProfileData:
        return CreateUserProfileData(
            auth_user_id="firebase_uid_123",
            username="jperez",
            first_name="Juan",
            last_name="Perez",
            image_uri="http://example.com/image.jpg",
            dni="41234567",
            location="Buenos Aires",
        )

    # ====================== TESTS ====================== #

    def test_create_user_profile(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(user_profile_data)

        assert created_user_profile.id is not None
        assert created_user_profile.username == user_profile_data.username()
        assert created_user_profile.first_name == user_profile_data.first_name()
        assert created_user_profile.last_name == user_profile_data.last_name()
        assert created_user_profile.image_uri == user_profile_data.image_uri()
        assert created_user_profile.dni == user_profile_data.dni()
        assert created_user_profile.location == user_profile_data.location()
        assert created_user_profile.created_at is not None
        assert created_user_profile.updated_at is not None

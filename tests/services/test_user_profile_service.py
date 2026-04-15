from collections.abc import Generator

import pytest
from sqlalchemy.orm import Session

from app.exceptions.not_found_error import NotFoundError
from app.models.create_user_profile_data import CreateUserProfileData
from app.models.update_user_profile_data import UpdateUserProfileData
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
            user_id="v4xpr8hLrLR3W5VUTN2zZ3XXKrF3",
            username="jperez",
            first_name="Juan",
            last_name="Perez",
            image_uri="http://example.com/image.jpg",
            dni="41234567",
            location="Buenos Aires",
        )

    # ====================== TESTS - CREATE USER PROFILE ====================== #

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

    # ====================== TESTS - UPDATE USER PROFILE ====================== #

    def test_update_user_profile(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(user_profile_data)
        user_profile_id = created_user_profile.id
        created_at = created_user_profile.created_at
        updated_at = created_user_profile.updated_at

        update_user_profile_data = UpdateUserProfileData(
            username="jlopez",
            first_name="Juan",
            last_name="Lopez",
            image_uri="http://example.com.ar/image.jpg",
            dni="41234568",
            location="Mendoza",
        )

        updated_user_profile = self._user_profile_service.update_user_profile(
            created_user_profile.id, update_user_profile_data
        )

        assert updated_user_profile.id == user_profile_id
        assert updated_user_profile.username == update_user_profile_data.username()
        assert updated_user_profile.first_name == update_user_profile_data.first_name()
        assert updated_user_profile.last_name == update_user_profile_data.last_name()
        assert updated_user_profile.image_uri == update_user_profile_data.image_uri()
        assert updated_user_profile.dni == update_user_profile_data.dni()
        assert updated_user_profile.location == update_user_profile_data.location()
        assert updated_user_profile.created_at == created_at
        assert updated_user_profile.updated_at != updated_at

    def test_update_user_profile_not_found(self) -> None:
        update_user_profile_data = UpdateUserProfileData(
            username="jlopez",
            first_name="Juan",
            last_name="Lopez",
            image_uri="http://example.com.ar/image.jpg",
            dni="41234568",
            location="Mendoza",
        )

        with pytest.raises(NotFoundError, match="User profile '9999' not found"):
            self._user_profile_service.update_user_profile(9999, update_user_profile_data)

    # ====================== TESTS - GET USER PROFILE ====================== #

    def test_get_user_profile_by_user_profile_id(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(user_profile_data)
        user_profile_id = created_user_profile.id

        retrieved_user_profile = self._user_profile_service.get_user_profile_by_user_profile_id(
            user_profile_id
        )

        assert retrieved_user_profile.id == user_profile_id
        assert retrieved_user_profile.username == user_profile_data.username()
        assert retrieved_user_profile.first_name == user_profile_data.first_name()
        assert retrieved_user_profile.last_name == user_profile_data.last_name()
        assert retrieved_user_profile.image_uri == user_profile_data.image_uri()
        assert retrieved_user_profile.dni == user_profile_data.dni()
        assert retrieved_user_profile.location == user_profile_data.location()
        assert retrieved_user_profile.created_at is not None
        assert retrieved_user_profile.updated_at is not None

    def test_get_user_profile_by_user_profile_id_not_found(self) -> None:
        with pytest.raises(NotFoundError, match="User profile '9999' not found"):
            self._user_profile_service.get_user_profile_by_user_profile_id(9999)

    def test_get_user_profile_by_user_id(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(user_profile_data)
        user_id = created_user_profile.user_id

        retrieved_user_profile = self._user_profile_service.get_user_profile_by_user_id(user_id)

        assert retrieved_user_profile.id == created_user_profile.id
        assert retrieved_user_profile.username == user_profile_data.username()
        assert retrieved_user_profile.first_name == user_profile_data.first_name()
        assert retrieved_user_profile.last_name == user_profile_data.last_name()
        assert retrieved_user_profile.image_uri == user_profile_data.image_uri()
        assert retrieved_user_profile.dni == user_profile_data.dni()
        assert retrieved_user_profile.location == user_profile_data.location()
        assert retrieved_user_profile.created_at is not None
        assert retrieved_user_profile.updated_at is not None

    def test_get_user_profile_by_user_id_not_found(self) -> None:
        with pytest.raises(
            NotFoundError, match="User profile with user_id 'nonexistent_user_id' not found"
        ):
            self._user_profile_service.get_user_profile_by_user_id("nonexistent_user_id")

from collections.abc import Generator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.orm import Session

from app.exceptions.domain_error import DomainError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.services.models.create_user_profile_data import CreateUserProfileData
from app.services.models.metrics_interval import MetricsInterval
from app.services.models.update_user_profile_data import UpdateUserProfileData
from app.services.models.user import User
from app.services.models.user_profile_status import UserProfileStatus
from app.services.models.user_role import UserRole
from app.services.user_profile_service import UserProfileService


class TestUserProfileService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._db_session = db_session
        self._user_profile_service: UserProfileService = UserProfileService(
            db_session=self._db_session,
        )

        yield

    # ====================== ACCESSING ====================== #

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _user(self) -> User:
        return User(self._user_id(), self._role())

    def _another_user(self) -> User:
        return User("another_user_id", self._role())

    def _admin_user(self) -> User:
        return User("admin_user_id", UserRole.ADMIN)

    def _create_user_profile_data(self) -> CreateUserProfileData:
        return CreateUserProfileData(
            username="jperez",
            email="jperez@mail.com",
            first_name="Juan",
            last_name="Perez",
            image_uri="http://example.com/image.jpg",
            dni="41234567",
            location="Buenos Aires",
            description="Vendo productos de electrónica",
        )

    def _another_create_user_profile_data(self) -> CreateUserProfileData:
        return CreateUserProfileData(
            username="jlopez",
            email="jlopez@mail.com",
            first_name="Juan",
            last_name="Lopez",
            image_uri="http://example.com.ar/image.jpg",
            dni="41234568",
            location="Mendoza",
            description="Artículos del hogar",
        )

    # ====================== TESTS - CREATE USER PROFILE ====================== #

    def test_create_user_profile(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )

        assert created_user_profile.id is not None
        assert created_user_profile.username == user_profile_data.username()
        assert created_user_profile.email == user_profile_data.email()
        assert created_user_profile.first_name == user_profile_data.first_name()
        assert created_user_profile.last_name == user_profile_data.last_name()
        assert created_user_profile.image_uri == user_profile_data.image_uri()
        assert created_user_profile.dni == user_profile_data.dni()
        assert created_user_profile.location == user_profile_data.location()
        assert created_user_profile.description == user_profile_data.description()
        assert created_user_profile.status == UserProfileStatus.ACTIVE
        assert created_user_profile.created_at is not None
        assert created_user_profile.updated_at is not None

    # ====================== TESTS - UPDATE USER PROFILE ====================== #

    def test_update_user_profile(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id
        created_at = created_user_profile.created_at
        updated_at = created_user_profile.updated_at

        update_user_profile_data = UpdateUserProfileData(
            username="jlopez",
            email="jlopez@mail.com",
            first_name="Juan",
            last_name="Lopez",
            image_uri="http://example.com.ar/image.jpg",
            dni="41234568",
            location="Mendoza",
            description="Ahora vendo indumentaria",
        )

        updated_user_profile = self._user_profile_service.update_user_profile(
            self._user(),
            created_user_profile.id,
            update_user_profile_data,
        )

        assert updated_user_profile.id == user_profile_id
        assert updated_user_profile.username == update_user_profile_data.username()
        assert updated_user_profile.email == update_user_profile_data.email()
        assert updated_user_profile.first_name == update_user_profile_data.first_name()
        assert updated_user_profile.last_name == update_user_profile_data.last_name()
        assert updated_user_profile.image_uri == update_user_profile_data.image_uri()
        assert updated_user_profile.dni == update_user_profile_data.dni()
        assert updated_user_profile.location == update_user_profile_data.location()
        assert updated_user_profile.description == update_user_profile_data.description()
        assert updated_user_profile.status == UserProfileStatus.ACTIVE
        assert updated_user_profile.created_at == created_at
        assert updated_user_profile.updated_at != updated_at

    def test_update_user_profile_not_found(self) -> None:
        update_user_profile_data = UpdateUserProfileData(
            username="jlopez",
            email="jlopez@mail.com",
            first_name="Juan",
            last_name="Lopez",
            image_uri="http://example.com.ar/image.jpg",
            dni="41234568",
            location="Mendoza",
            description="Ahora vendo indumentaria",
        )

        with pytest.raises(NotFoundError, match="User profile '9999' not found"):
            self._user_profile_service.update_user_profile(
                self._user(),
                9999,
                update_user_profile_data,
            )

    def test_update_user_profile_not_belonging_to_user(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id

        update_user_profile_data = UpdateUserProfileData(
            username="jlopez",
            email="jlopez@mail.com",
            first_name="Juan",
            last_name="Lopez",
            image_uri="http://example.com.ar/image.jpg",
            dni="41234568",
            location="Mendoza",
            description="Ahora vendo indumentaria",
        )

        with pytest.raises(
            PermissionsError, match=f"Not allowed to update user profile '{user_profile_id}'"
        ):
            self._user_profile_service.update_user_profile(
                self._another_user(),
                user_profile_id,
                update_user_profile_data,
            )

    # ====================== TESTS - GET USER PROFILE ====================== #

    def test_get_user_profile_by_user_profile_id(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id

        retrieved_user_profile = self._user_profile_service.get_user_profile_by_user_profile_id(
            self._user(),
            user_profile_id,
        )

        assert retrieved_user_profile.id == user_profile_id
        assert retrieved_user_profile.username == user_profile_data.username()
        assert retrieved_user_profile.email == user_profile_data.email()
        assert retrieved_user_profile.first_name == user_profile_data.first_name()
        assert retrieved_user_profile.last_name == user_profile_data.last_name()
        assert retrieved_user_profile.image_uri == user_profile_data.image_uri()
        assert retrieved_user_profile.dni == user_profile_data.dni()
        assert retrieved_user_profile.location == user_profile_data.location()
        assert retrieved_user_profile.status == UserProfileStatus.ACTIVE
        assert retrieved_user_profile.created_at == created_user_profile.created_at
        assert retrieved_user_profile.updated_at == created_user_profile.updated_at

    def test_get_user_profile_by_user_profile_id_not_found(self) -> None:
        with pytest.raises(NotFoundError, match="User profile '9999' not found"):
            self._user_profile_service.get_user_profile_by_user_profile_id(self._user(), 9999)

    def test_get_user_profile_by_user_id(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )

        retrieved_user_profile = self._user_profile_service.get_user_profile_by_user_id(
            self._user()
        )

        assert retrieved_user_profile.id == created_user_profile.id
        assert retrieved_user_profile.username == user_profile_data.username()
        assert retrieved_user_profile.first_name == user_profile_data.first_name()
        assert retrieved_user_profile.last_name == user_profile_data.last_name()
        assert retrieved_user_profile.image_uri == user_profile_data.image_uri()
        assert retrieved_user_profile.dni == user_profile_data.dni()
        assert retrieved_user_profile.location == user_profile_data.location()
        assert retrieved_user_profile.created_at == created_user_profile.created_at
        assert retrieved_user_profile.updated_at == created_user_profile.updated_at

    def test_get_user_profile_by_user_id_not_found(self) -> None:
        with pytest.raises(
            NotFoundError,
            match="User profile with user_id 'v4xpr8hLrLR3W5VUTN2zZ3XXKrF3' not found",
        ):
            self._user_profile_service.get_user_profile_by_user_id(self._user())

    # ====================== TESTS - GET USERNAME ====================== #

    def test_get_username_successfully(self) -> None:
        user_profile_data = self._create_user_profile_data()
        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )

        username = self._user_profile_service.get_username(created_user_profile.id)

        assert username == user_profile_data.username()

    def test_get_username_not_found(self) -> None:
        non_existing_profile_id = 9999
        with pytest.raises(
            NotFoundError,
            match=f"User profile with profile_id '{non_existing_profile_id}' not found",
        ):
            self._user_profile_service.get_username(non_existing_profile_id)

    # ====================== TESTS - ADMIN - GET USER PROFILES ====================== #

    def test_admin_get_user_profiles_when_no_user_profiles(self) -> None:
        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email=None,
        )

        assert admin_page.profiles == []
        assert admin_page.total_count == 0

    def test_admin_get_user_profiles_with_user_profiles(self) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        created_user_profile_1 = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        created_user_profile_2 = self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email=None,
        )

        assert len(admin_page.profiles) == 2
        assert admin_page.total_count == 2

        assert admin_page.profiles[0].id == created_user_profile_2.id
        assert admin_page.profiles[0].username == user_profile_data_2.username()
        assert admin_page.profiles[0].first_name == user_profile_data_2.first_name()
        assert admin_page.profiles[0].last_name == user_profile_data_2.last_name()
        assert admin_page.profiles[0].image_uri == user_profile_data_2.image_uri()
        assert admin_page.profiles[0].dni == user_profile_data_2.dni()
        assert admin_page.profiles[0].location == user_profile_data_2.location()
        assert admin_page.profiles[0].created_at == created_user_profile_2.created_at
        assert admin_page.profiles[0].updated_at == created_user_profile_2.updated_at

        assert admin_page.profiles[1].id == created_user_profile_1.id
        assert admin_page.profiles[1].username == user_profile_data_1.username()
        assert admin_page.profiles[1].first_name == user_profile_data_1.first_name()
        assert admin_page.profiles[1].last_name == user_profile_data_1.last_name()
        assert admin_page.profiles[1].image_uri == user_profile_data_1.image_uri()
        assert admin_page.profiles[1].dni == user_profile_data_1.dni()
        assert admin_page.profiles[1].location == user_profile_data_1.location()
        assert admin_page.profiles[1].created_at == created_user_profile_1.created_at
        assert admin_page.profiles[1].updated_at == created_user_profile_1.updated_at

    def test_admin_get_user_profiles_with_pagination(self) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        created_user_profile_1 = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        created_user_profile_2 = self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        admin_page_1 = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=1,
            optional_name_or_email=None,
        )

        assert len(admin_page_1.profiles) == 1
        assert admin_page_1.total_count == 2

        assert admin_page_1.profiles[0].id == created_user_profile_2.id
        assert admin_page_1.profiles[0].username == user_profile_data_2.username()
        assert admin_page_1.profiles[0].first_name == user_profile_data_2.first_name()
        assert admin_page_1.profiles[0].last_name == user_profile_data_2.last_name()
        assert admin_page_1.profiles[0].image_uri == user_profile_data_2.image_uri()
        assert admin_page_1.profiles[0].dni == user_profile_data_2.dni()
        assert admin_page_1.profiles[0].location == user_profile_data_2.location()
        assert admin_page_1.profiles[0].created_at == created_user_profile_2.created_at
        assert admin_page_1.profiles[0].updated_at == created_user_profile_2.updated_at

        admin_page_2 = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=2,
            page_size=1,
            optional_name_or_email=None,
        )

        assert len(admin_page_2.profiles) == 1
        assert admin_page_2.total_count == 2

        assert admin_page_2.profiles[0].id == created_user_profile_1.id
        assert admin_page_2.profiles[0].username == user_profile_data_1.username()
        assert admin_page_2.profiles[0].first_name == user_profile_data_1.first_name()
        assert admin_page_2.profiles[0].last_name == user_profile_data_1.last_name()
        assert admin_page_2.profiles[0].image_uri == user_profile_data_1.image_uri()
        assert admin_page_2.profiles[0].dni == user_profile_data_1.dni()
        assert admin_page_2.profiles[0].location == user_profile_data_1.location()
        assert admin_page_2.profiles[0].created_at == created_user_profile_1.created_at
        assert admin_page_2.profiles[0].updated_at == created_user_profile_1.updated_at

    def test_admin_get_user_profiles_not_allowed(self) -> None:
        with pytest.raises(PermissionsError, match="Admin role required"):
            self._user_profile_service.admin_get_user_profiles(
                self._user(),
                page=1,
                page_size=10,
                optional_name_or_email=None,
            )

    def test_admin_get_user_profiles_with_name_filter(self) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        created_user_profile_1 = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email="perez",
        )

        assert len(admin_page.profiles) == 1
        assert admin_page.total_count == 1

        assert admin_page.profiles[0].id == created_user_profile_1.id
        assert admin_page.profiles[0].username == user_profile_data_1.username()
        assert admin_page.profiles[0].first_name == user_profile_data_1.first_name()
        assert admin_page.profiles[0].last_name == user_profile_data_1.last_name()
        assert admin_page.profiles[0].image_uri == user_profile_data_1.image_uri()
        assert admin_page.profiles[0].dni == user_profile_data_1.dni()
        assert admin_page.profiles[0].location == user_profile_data_1.location()
        assert admin_page.profiles[0].created_at == created_user_profile_1.created_at
        assert admin_page.profiles[0].updated_at == created_user_profile_1.updated_at

    def test_admin_get_user_profiles_with_email_filter(self) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        created_user_profile_1 = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email="jperez",
        )

        assert len(admin_page.profiles) == 1
        assert admin_page.total_count == 1

        assert admin_page.profiles[0].id == created_user_profile_1.id
        assert admin_page.profiles[0].username == user_profile_data_1.username()
        assert admin_page.profiles[0].first_name == user_profile_data_1.first_name()
        assert admin_page.profiles[0].last_name == user_profile_data_1.last_name()
        assert admin_page.profiles[0].image_uri == user_profile_data_1.image_uri()
        assert admin_page.profiles[0].dni == user_profile_data_1.dni()
        assert admin_page.profiles[0].location == user_profile_data_1.location()
        assert admin_page.profiles[0].created_at == created_user_profile_1.created_at
        assert admin_page.profiles[0].updated_at == created_user_profile_1.updated_at

    def test_admin_get_user_profiles_with_full_name_filter(self) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        created_user_profile_1 = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email="juan perez",
        )

        assert len(admin_page.profiles) == 1
        assert admin_page.total_count == 1
        assert admin_page.profiles[0].id == created_user_profile_1.id

    def test_admin_get_user_profiles_with_name_or_email_filter_across_different_profiles(
        self,
    ) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()
        user_profile_data_matching_only_by_email = CreateUserProfileData(
            username="mdiaz",
            email="perez.contact@mail.com",
            first_name="Maria",
            last_name="Diaz",
            image_uri="http://example.com/mdiaz.jpg",
            dni="41234569",
            location="Cordoba",
            description="Productos de bazar",
        )

        self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )
        self._user_profile_service.create_user_profile(
            User("yet_another_user_id", self._role()),
            user_profile_data_matching_only_by_email,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email="perez",
        )

        assert len(admin_page.profiles) == 2
        assert admin_page.total_count == 2

    def test_admin_get_user_profiles_with_name_or_email_filter_no_match(self) -> None:
        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )
        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email="nonexistent",
        )

        assert len(admin_page.profiles) == 0
        assert admin_page.total_count == 0

    def test_admin_get_user_profiles_with_name_filter_ignoring_accents(self) -> None:
        user_profile_data = CreateUserProfileData(
            username="mmorales",
            email="mmorales@mail.com",
            first_name="María",
            last_name="Morales",
            image_uri="http://example.com/mmorales.jpg",
            dni="41234570",
            location="Rosario",
            description="Indumentaria y accesorios",
        )

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )

        admin_page = self._user_profile_service.admin_get_user_profiles(
            self._admin_user(),
            page=1,
            page_size=10,
            optional_name_or_email="Maria Morales",
        )

        assert len(admin_page.profiles) == 1
        assert admin_page.total_count == 1
        assert admin_page.profiles[0].id == created_user_profile.id

    # ====================== TESTS - ADMIN - BLOCK USER PROFILES ====================== #

    def test_admin_block_user_profile(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id
        user_profile_updated_at = created_user_profile.updated_at

        blocked_user_profile = self._user_profile_service.admin_block_user_profile(
            self._admin_user(),
            user_profile_id,
        )

        assert blocked_user_profile.id == user_profile_id
        assert blocked_user_profile.username == user_profile_data.username()
        assert blocked_user_profile.email == user_profile_data.email()
        assert blocked_user_profile.first_name == user_profile_data.first_name()
        assert blocked_user_profile.last_name == user_profile_data.last_name()
        assert blocked_user_profile.image_uri == user_profile_data.image_uri()
        assert blocked_user_profile.dni == user_profile_data.dni()
        assert blocked_user_profile.location == user_profile_data.location()
        assert blocked_user_profile.status == UserProfileStatus.BLOCKED
        assert blocked_user_profile.created_at == created_user_profile.created_at
        assert blocked_user_profile.updated_at != user_profile_updated_at

    def test_admin_block_user_profile_not_found(self) -> None:
        with pytest.raises(NotFoundError, match="User profile '9999' not found"):
            self._user_profile_service.admin_block_user_profile(self._admin_user(), 9999)

    def test_admin_block_user_profile_not_allowed(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._user_profile_service.admin_block_user_profile(
                self._another_user(), user_profile_id
            )

    def test_admin_block_its_own_user_profile_not_allowed(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._admin_user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id

        with pytest.raises(PermissionsError, match="Admins cannot block their own user profile"):
            self._user_profile_service.admin_block_user_profile(self._admin_user(), user_profile_id)

    def test_admin_activate_user_profile(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id
        user_profile_updated_at = created_user_profile.updated_at

        self._user_profile_service.admin_block_user_profile(
            self._admin_user(),
            user_profile_id,
        )

        active_user_profile = self._user_profile_service.admin_activate_user_profile(
            self._admin_user(),
            user_profile_id,
        )

        assert active_user_profile.id == user_profile_id
        assert active_user_profile.username == user_profile_data.username()
        assert active_user_profile.email == user_profile_data.email()
        assert active_user_profile.first_name == user_profile_data.first_name()
        assert active_user_profile.last_name == user_profile_data.last_name()
        assert active_user_profile.image_uri == user_profile_data.image_uri()
        assert active_user_profile.dni == user_profile_data.dni()
        assert active_user_profile.location == user_profile_data.location()
        assert active_user_profile.status == UserProfileStatus.ACTIVE
        assert active_user_profile.created_at == created_user_profile.created_at
        assert active_user_profile.updated_at != user_profile_updated_at

    def test_admin_activate_user_profile_not_found(self) -> None:
        with pytest.raises(NotFoundError, match="User profile '9999' not found"):
            self._user_profile_service.admin_activate_user_profile(self._admin_user(), 9999)

    def test_admin_activate_user_profile_not_allowed(self) -> None:
        user_profile_data = self._create_user_profile_data()

        created_user_profile = self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data,
        )
        user_profile_id = created_user_profile.id

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._user_profile_service.admin_activate_user_profile(
                self._another_user(), user_profile_id
            )

    # ====================== TESTS - METRICS ====================== #

    def test_get_user_metrics_when_no_user_profiles(self) -> None:
        start_date = datetime.now(UTC) - timedelta(days=7)
        end_date = datetime.now(UTC)

        metrics = self._user_profile_service.get_user_metrics(
            self._admin_user(),
            start_date=start_date,
            end_date=end_date,
            interval=MetricsInterval.DAILY,
        )

        assert metrics.total_users_overall() == 0
        assert metrics.total_users_by_interval() == {}

    def test_get_user_metrics_with_user_profiles(self) -> None:
        today = datetime.now(UTC)
        start_date = today - timedelta(days=1)
        end_date = today + timedelta(days=1)

        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )

        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        metrics = self._user_profile_service.get_user_metrics(
            self._admin_user(),
            start_date=start_date,
            end_date=end_date,
            interval=MetricsInterval.DAILY,
        )

        assert metrics.total_users_overall() == 2
        assert metrics.total_users_by_interval() == {
            today.date().isoformat(): 2,
        }

    def test_get_user_metrics_with_user_profiles_out_of_range(self) -> None:
        today = datetime.now(UTC)
        start_date = today - timedelta(days=7)
        end_date = today - timedelta(days=1)

        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )

        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        metrics = self._user_profile_service.get_user_metrics(
            self._admin_user(),
            start_date=start_date,
            end_date=end_date,
            interval=MetricsInterval.DAILY,
        )

        assert metrics.total_users_overall() == 0
        assert metrics.total_users_by_interval() == {}

    def test_get_user_metrics_not_allowed(self) -> None:
        start_date = datetime.now(UTC) - timedelta(days=7)
        end_date = datetime.now(UTC)

        with pytest.raises(PermissionsError, match="Admin role required"):
            self._user_profile_service.get_user_metrics(
                self._user(),
                start_date=start_date,
                end_date=end_date,
                interval=MetricsInterval.DAILY,
            )

    def test_get_user_metrics_with_invalid_dates(self) -> None:
        start_date = datetime.now(UTC)
        end_date = datetime.now(UTC) - timedelta(days=7)

        with pytest.raises(
            DomainError, match="End date must be greater than or equal to start date"
        ):
            self._user_profile_service.get_user_metrics(
                self._admin_user(),
                start_date=start_date,
                end_date=end_date,
                interval=MetricsInterval.DAILY,
            )

    def test_get_user_metrics_with_user_profiles_and_different_intervals(self) -> None:
        today = datetime.now(UTC)
        start_date = today - timedelta(days=30)
        end_date = today + timedelta(days=1)

        user_profile_data_1 = self._create_user_profile_data()
        user_profile_data_2 = self._another_create_user_profile_data()

        self._user_profile_service.create_user_profile(
            self._user(),
            user_profile_data_1,
        )

        self._user_profile_service.create_user_profile(
            self._another_user(),
            user_profile_data_2,
        )

        metrics_daily = self._user_profile_service.get_user_metrics(
            self._admin_user(),
            start_date=start_date,
            end_date=end_date,
            interval=MetricsInterval.DAILY,
        )

        assert metrics_daily.total_users_overall() == 2
        assert metrics_daily.total_users_by_interval() == {
            today.date().isoformat(): 2,
        }

        metrics_monthly = self._user_profile_service.get_user_metrics(
            self._admin_user(),
            start_date=start_date,
            end_date=end_date,
            interval=MetricsInterval.MONTHLY,
        )

        assert metrics_monthly.total_users_overall() == 2
        assert metrics_monthly.total_users_by_interval() == {
            today.strftime("%Y-%m"): 2,
        }

from datetime import datetime
from typing import NamedTuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError
from app.repositories.models.user_profile import UserProfile
from app.services.models.create_user_profile_data import CreateUserProfileData
from app.services.models.metrics_interval import MetricsInterval
from app.services.models.update_user_profile_data import UpdateUserProfileData
from app.services.models.user import User
from app.services.models.user_metrics_result import UserMetricsResult
from app.services.models.user_profile_status import UserProfileStatus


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
            description=user_profile_data.description(),
            status=UserProfileStatus.ACTIVE,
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
        user_profile: UserProfile,
        user_profile_data: UpdateUserProfileData,
    ) -> UserProfile:
        user_profile.syncronize_with(user_profile_data)

        self._db_session.commit()
        self._db_session.refresh(user_profile)

        return user_profile

    # ====================== MANAGING - ADMIN ====================== #

    def admin_block_user_profile(self, user: User, user_profile: UserProfile) -> UserProfile:
        user_profile.block()

        self._db_session.commit()
        self._db_session.refresh(user_profile)

        return user_profile

    def admin_activate_user_profile(self, user: User, user_profile: UserProfile) -> UserProfile:
        user_profile.activate()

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
            self._db_session.query(UserProfile).filter(UserProfile.id == user_profile_id).first()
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

    def get_username(self, profile_id: int) -> str:
        user_profile = (
            self._db_session.query(UserProfile).filter(UserProfile.id == profile_id).first()
        )
        if user_profile is None:
            raise NotFoundError(f"User profile with profile_id '{profile_id}' not found")
        return user_profile.username

    # ====================== QUERYING - ADMIN ====================== #

    def admin_get_user_profiles(
        self,
        user: User,
        page: int,
        page_size: int,
        optional_name_or_email: str | None,
    ) -> AdminUserProfilesPage:
        query = self._db_session.query(UserProfile)

        if optional_name_or_email is not None:
            full_name = UserProfile.first_name + " " + UserProfile.last_name
            unaccented_term = func.unaccent(f"%{optional_name_or_email}%")
            query = query.filter(
                func.unaccent(UserProfile.first_name).ilike(unaccented_term)
                | func.unaccent(UserProfile.last_name).ilike(unaccented_term)
                | func.unaccent(full_name).ilike(unaccented_term)
                | func.unaccent(UserProfile.email).ilike(unaccented_term)
            )

        offset = (page - 1) * page_size

        profiles = (
            query.order_by(UserProfile.created_at.desc()).offset(offset).limit(page_size).all()
        )
        total_count = query.count()
        return AdminUserProfilesPage(profiles=profiles, total_count=total_count)

    # ====================== QUERYING - METRICS ====================== #

    def _get_total_users_overall(
        self,
        start_date: datetime,
        end_date: datetime,
    ) -> int:
        return (
            self._db_session.query(UserProfile)
            .filter(UserProfile.created_at >= start_date, UserProfile.created_at <= end_date)
            .count()
        )

    def _get_total_users_by_interval(
        self, start_date: datetime, end_date: datetime, interval: MetricsInterval
    ) -> dict[str, int]:
        profiles = (
            self._db_session.query(UserProfile.created_at)
            .filter(UserProfile.created_at >= start_date, UserProfile.created_at <= end_date)
            .all()
        )

        counts: dict = {}
        for profile in profiles:
            dt: datetime = profile.created_at

            if interval == MetricsInterval.DAILY:
                # Agrupamos por YYYY-MM-DD
                key = dt.strftime("%Y-%m-%d")
            elif interval == MetricsInterval.WEEKLY:
                # Agrupamos por Año-Semana
                key = dt.strftime("%Y-W%W")
            elif interval == MetricsInterval.MONTHLY:
                # Agrupamos por YYYY-MM
                key = dt.strftime("%Y-%m")
            elif interval == MetricsInterval.YEARLY:
                # Agrupamos por YYYY
                key = dt.strftime("%Y")
            else:
                raise ValueError(f"Invalid interval: {interval}")

            counts[key] = counts.get(key, 0) + 1

        return counts

    def get_user_metrics(
        self,
        user: User,
        start_date: datetime,
        end_date: datetime,
        interval: MetricsInterval,
    ) -> UserMetricsResult:
        return UserMetricsResult(
            total_users_overall=self._get_total_users_overall(
                start_date,
                end_date,
            ),
            total_users_by_interval=self._get_total_users_by_interval(
                start_date,
                end_date,
                interval,
            ),
        )

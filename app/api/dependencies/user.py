from typing import Annotated

from fastapi import Depends, Header

from app.api.dependencies.header import (
    UserIdDependency,
    UserProfileIdDependency,
    UserRoleDependency,
)
from app.services.models.user import User
from app.services.models.user_role import UserRole


def get_user(
    user_id: UserIdDependency,
    user_profile_id: UserProfileIdDependency,
    user_role: UserRoleDependency,
) -> User:
    return User(user_id, user_profile_id, user_role)


UserDependency = Annotated[User, Depends(get_user)]


def get_optional_user(
    user_id: Annotated[str | None, Header(alias="X-User-ID")] = None,
    user_profile_id: Annotated[str | None, Header(alias="X-User-Profile-ID")] = None,
    user_role: Annotated[UserRole | None, Header(alias="X-User-Role")] = None,
) -> User | None:
    if user_id is None or user_profile_id is None or user_role is None:
        return None

    return User(user_id, user_profile_id, user_role)

from typing import Annotated

from fastapi import Depends

from app.api.dependencies.header import (
    UserIdDependency,
    UserProfileIdDependency,
    UserRoleDependency,
)
from app.services.models.user import User


def get_user(
    user_id: UserIdDependency,
    profile_id: UserProfileIdDependency,
    user_role: UserRoleDependency,
) -> User:
    return User(user_id, profile_id, user_role)


UserDependency = Annotated[User, Depends(get_user)]

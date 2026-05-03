from typing import Annotated

from fastapi import Depends

from app.api.dependencies.header import (
    UserIdDependency,
    UserRoleDependency,
)
from app.services.models.user import User


def get_user(
    user_id: UserIdDependency,
    user_role: UserRoleDependency,
) -> User:
    return User(user_id, user_role)


UserDependency = Annotated[User, Depends(get_user)]

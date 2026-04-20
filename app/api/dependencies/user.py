

from typing import Annotated

from fastapi import Depends

from app.api.dependencies.header import RoleDependency, UserIdDependency
from app.services.models.user import User


def get_user(user_id: UserIdDependency, roles: RoleDependency) -> User:
    return User(user_id, roles)

UserDependency = Annotated[User, Depends(get_user)]

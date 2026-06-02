from typing import Annotated

from fastapi import Depends, HTTPException, status

from app.api.dependencies.header import ProfileIdDependency, RoleDependency, UserIdDependency
from app.services.models.user import User
from app.services.models.user_roles import UserRole


def get_user(
    user_id: UserIdDependency, profile_id: ProfileIdDependency, role: RoleDependency
) -> User:
    return User(user_id, profile_id, role)


def get_customer(user: Annotated[User, Depends(get_user)]) -> User:
    if user.role() != UserRole.CUSTOMER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only customers can perform this action"
        )
    return user


def require_customer_role(role: RoleDependency) -> None:
    if role != UserRole.CUSTOMER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only customers can perform this action"
        )


UserDependency = Annotated[User, Depends(get_user)]
CustomerDependency = Annotated[User, Depends(get_customer)]
CustomerRoleDependency = Annotated[None, Depends(require_customer_role)]

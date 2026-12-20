# app/dependencies/headers.py
from typing import Annotated

from fastapi import Header

from app.services.models.user_roles import UserRole

UserIdDependency = Annotated[
    str,
    Header(
        alias="X-User-ID",
        description="ID del usuario (Firebase UID) inyectado por el API Gateway",
    ),
]

UserProfileIdDependency = Annotated[
    str,
    Header(
        alias="X-User-Profile-ID",
        description="ID del perfil del usuario inyectado por el API Gateway",
    ),
]

UserRoleDependency = Annotated[
    UserRole,
    Header(
        alias="X-User-Role",
        description="Rol del usuario inyectado por el API Gateway",
    ),
]

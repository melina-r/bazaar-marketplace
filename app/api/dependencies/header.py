# app/dependencies/headers.py
from typing import Annotated

from fastapi import Header

from app.services.models.user_roles import UserRole

UserIdDependency = Annotated[
    str,
    Header(alias="X-User-ID", description="ID del usuario inyectado por el API Gateway"),
]

RoleDependency = Annotated[
    UserRole,
    Header(alias="X-User-Role", description="Rol del usuario inyectado por el API Gateway"),
]

ProfileIdDependency = Annotated[
    str,
    Header(
        alias="X-User-Profile-ID",
        description="ID de perfil del usuario inyectado por el API Gateway",
    ),
]

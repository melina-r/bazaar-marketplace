# app/dependencies/headers.py
from typing import Annotated

from fastapi import Header

UserProfileIdDependency = Annotated[
    str,
    Header(alias="X-Profile-ID", description="Profile ID del usuario inyectado por el API Gateway"),
]

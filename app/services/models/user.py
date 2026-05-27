from dataclasses import dataclass

from app.services.models.user_roles import UserRole


@dataclass(frozen=True)
class User:
    user_id: str
    profile_id: str
    role: UserRole

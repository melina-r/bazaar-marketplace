from app.services.models.user_roles import UserRole


class User:
    def __init__(self, user_id: str, profile_id: str, role: UserRole) -> None:
        self._user_id = user_id
        self._profile_id = profile_id
        self._role = role

    def user_id(self) -> str:
        return self._user_id

    def profile_id(self) -> str:
        return self._profile_id

    def role(self) -> UserRole:
        return self._role

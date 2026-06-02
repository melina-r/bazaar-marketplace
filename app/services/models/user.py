from app.services.models.user_role import UserRole


class User:
    def __init__(
        self,
        user_id: str,
        user_profile_id: str,
        user_role: UserRole,
    ):
        self._user_id = user_id
        self._user_profile_id = user_profile_id
        self._user_role = user_role

    def user_id(self) -> str:
        return self._user_id

    def profile_id(self) -> str:
        return self._user_profile_id

    def role(self) -> UserRole:
        return self._user_role

    def is_admin(self) -> bool:
        return self._user_role == UserRole.ADMIN

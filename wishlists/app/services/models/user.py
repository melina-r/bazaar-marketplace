from app.services.models.user_roles import UserRole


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

    def user_profile_id(self) -> str:
        return self._user_profile_id

    def user_role(self) -> UserRole:
        return self._user_role

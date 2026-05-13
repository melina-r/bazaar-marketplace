from app.services.models.user_role import UserRole


class User:
    def __init__(self, user_id: str, role: UserRole):
        self._user_id = user_id
        self._role = role

    def user_id(self) -> str:
        return self._user_id

    def role(self) -> UserRole:
        return self._role

    def is_admin(self) -> bool:
        return self.role() == UserRole.ADMIN

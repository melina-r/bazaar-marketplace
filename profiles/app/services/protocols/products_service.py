from typing import Protocol

from app.services.models.user import User


class ProductsService(Protocol):
    def block_user_products(self, user: User, target_user_profile_id: int) -> None: ...

    def activate_user_products(self, user: User, target_user_profile_id: int) -> None: ...

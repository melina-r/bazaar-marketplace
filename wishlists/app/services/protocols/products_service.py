from typing import Protocol

from app.clients.models.product import Product
from app.services.models.user import User


class ProductsService(Protocol):
    def get_product(self, user: User, product_id: str) -> Product: ...

    def get_products(self, user: User, product_ids: list[str]) -> list[Product]: ...

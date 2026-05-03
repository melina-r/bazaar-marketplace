from typing import Protocol

from app.clients.models.product import Product


class ProductsService(Protocol):
    def get_product(self, product_id: str) -> Product: ...

    def get_products(self, product_ids: list[str]) -> list[Product]: ...

from dataclasses import dataclass


@dataclass(frozen=True)
class WishlistItemView:
    id: str
    product_id: str
    title: str
    unit_price: float
    image_uris: list[str]
    stock: int
    status: str

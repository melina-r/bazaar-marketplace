from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class CartItemView:
    id: str
    user_profile_id: str
    product_id: str
    seller_id: str
    quantity: int
    title: str
    unit_price: float
    image_uris: list[str]
    stock: int
    status: str
    line_total: float
    created_at: datetime
    updated_at: datetime

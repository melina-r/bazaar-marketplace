from dataclasses import dataclass
from datetime import datetime
from typing import Any


@dataclass
class CartItem:
    id: str
    user_profile_id: str
    product_id: str
    quantity: int
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_document(cls, document: dict[str, Any]) -> "CartItem":
        return cls(
            id=str(document["_id"]),
            user_profile_id=document["user_profile_id"],
            product_id=document["product_id"],
            quantity=document["quantity"],
            created_at=document["created_at"],
            updated_at=document["updated_at"],
        )

from __future__ import annotations

import re

import httpx

from app.clients.models.cart_item import CartItem


class CartAPIResponseBuilder:
    _DEFAULT_ITEMS: list[CartItem] = [
        CartItem(
            product_id="7",
            seller_id="seller_001",
            title="Remera manga corta",
            quantity=2,
            unit_price=75.0,
        )
    ]

    def __init__(self, base_url: str) -> None:
        self._url = f"{base_url}/carts/me"
        self._clear_url = re.compile(f"{re.escape(base_url)}/internal/carts/[^/]+")
        self._items: list[CartItem] = list(self._DEFAULT_ITEMS)
        self._status_code: int = 200

    def configure(
        self,
        items: list[CartItem] | None = None,
        status_code: int = 200,
    ) -> None:
        if items is not None:
            self._items = items
        self._status_code = status_code

    def url(self) -> str:
        return self._url

    def response(self, request: httpx.Request) -> httpx.Response:
        if self._status_code != 200:
            return httpx.Response(status_code=self._status_code)

        data = [
            {
                "productId": item.product_id(),
                "sellerId": item.seller_id(),
                "quantity": item.quantity(),
                "title": item.title(),
                "unitPrice": item.unit_price(),
                "lineTotal": round(item.unit_price() * item.quantity(), 2),
                "id": "cart-item",
                "userProfileId": "profile-123",
                "imageUris": [],
                "stock": 10,
                "status": "active",
                "createdAt": "2026-01-01T00:00:00",
                "updatedAt": "2026-01-01T00:00:00",
            }
            for item in self._items
        ]
        total = round(sum(item.unit_price() * item.quantity() for item in self._items), 2)
        return httpx.Response(
            status_code=200,
            json={"data": data, "total": total},
        )

    def clear_url(self) -> str:
        return self._clear_url.pattern

    def clear_response(self, status_code: int = 200) -> httpx.Response:
        if status_code != 200:
            return httpx.Response(status_code=status_code)
        return httpx.Response(status_code=200, json={"data": [], "total": 0.0})

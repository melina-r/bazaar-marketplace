from __future__ import annotations

import httpx


class ProductsAPIResponseBuilder:
    def __init__(self, base_url: str) -> None:
        self._base_url = base_url
        self._lock_status_code: int = 204

    def configure_lock(self, status_code: int = 204) -> None:
        self._lock_status_code = status_code

    def lock_url(self) -> str:
        return f"{self._base_url}/internal/products/stock-locks"

    def lock_response(self, request: httpx.Request) -> httpx.Response:
        return httpx.Response(status_code=self._lock_status_code)

    def release_url(self, order_id: int) -> str:
        return f"{self._base_url}/internal/products/stock-locks/{order_id}"

    def release_url_pattern(self) -> str:
        return rf"{self._base_url}/internal/products/stock-locks/\d+"

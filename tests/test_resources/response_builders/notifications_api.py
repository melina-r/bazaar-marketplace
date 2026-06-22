from __future__ import annotations

import httpx


class NotificationsAPIResponseBuilder:
    def __init__(self, base_url: str) -> None:
        self._base_url = base_url

    def url(self) -> str:
        return f"{self._base_url}/notifications/orders"

    def response(self, request: httpx.Request) -> httpx.Response:
        return httpx.Response(status_code=204)

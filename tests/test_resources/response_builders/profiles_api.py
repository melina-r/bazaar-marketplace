from __future__ import annotations

import httpx


class ProfilesAPIResponseBuilder:
    _DEFAULT_FIRST_NAME = "Juan"
    _DEFAULT_LAST_NAME = "Pérez"

    def __init__(self, base_url: str) -> None:
        self._base_url = base_url.rstrip("/")
        self._first_name = self._DEFAULT_FIRST_NAME
        self._last_name = self._DEFAULT_LAST_NAME

    def configure(
        self,
        first_name: str | None = None,
        last_name: str | None = None,
    ) -> None:
        if first_name is not None:
            self._first_name = first_name
        if last_name is not None:
            self._last_name = last_name

    def url_pattern(self) -> str:
        return rf"{self._base_url}/user-profiles/[^/]+"

    def buyer_name(self) -> str:
        return f"{self._first_name} {self._last_name}"

    def response(self, request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            status_code=200,
            json={
                "data": {
                    "username": "testuser",
                    "firstName": self._first_name,
                    "lastName": self._last_name,
                }
            },
        )

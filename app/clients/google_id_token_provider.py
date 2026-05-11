import time
from typing import cast

import google.auth.transport.requests
import google.oauth2.id_token

from app.logger.application_logger import application_logger

_REFRESH_SAFETY_SECONDS = 300


class GoogleIdTokenProvider:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self) -> None:
        self._tokens: dict[str, tuple[str, float]] = {}
        self._auth_request = google.auth.transport.requests.Request()
        self._unavailable = False

    # ====================== QUERYING ====================== #

    def fetch_token(self, audience: str) -> str | None:
        if self._unavailable:
            return None

        cached = self._tokens.get(audience)
        if cached is not None:
            cached_token, expires_at = cached
            if expires_at - _REFRESH_SAFETY_SECONDS > time.time():
                return cached_token

        try:
            fresh_token = cast(
                str, google.oauth2.id_token.fetch_id_token(self._auth_request, audience)
            )
        except Exception as exc:
            self._unavailable = True
            application_logger.emit_warning(
                f"Could not fetch Google ID token for audience '{audience}', "
                f"continuing without authentication: {exc}"
            )
            return None

        self._tokens[audience] = (fresh_token, time.time() + 3600)
        return fresh_token

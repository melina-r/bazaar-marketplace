import time
from typing import cast

import google.auth.transport.requests
import google.oauth2.id_token

from app.logger.application_logger import application_logger

_REFRESH_SAFETY_SECONDS = 300
_TOKEN_FETCH_TIMEOUT_SECONDS = 3  # Fail fast if Google service is slow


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
            start_time = time.time()
            fresh_token = cast(
                str, google.oauth2.id_token.fetch_id_token(self._auth_request, audience)
            )
            elapsed = time.time() - start_time

            if elapsed > 1.0:
                application_logger.emit_warning(
                    f"Google ID token fetch took {elapsed:.2f}s for audience '{audience}'. "
                    f"Consider pre-fetching tokens to avoid blocking requests."
                )

        except TimeoutError as exc:
            self._unavailable = True
            application_logger.emit_warning(
                f"Google ID token fetch timeout for audience '{audience}', "
                f"continuing without authentication: {exc}"
            )
            return None
        except Exception as exc:
            self._unavailable = True
            application_logger.emit_warning(
                f"Could not fetch Google ID token for audience '{audience}', "
                f"continuing without authentication: {exc}"
            )
            return None

       if not credentials.valid:
            credentials.refresh(self._request)

       return credentials.token

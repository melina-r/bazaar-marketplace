import os

from google.auth.compute_engine import IDTokenCredentials
from google.auth.transport.requests import Request


class GoogleIdTokenProvider:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self) -> None:
        # Cloud Run sets K_SERVICE on every revision; its absence means we
        # are running locally or in tests and outbound auth does not apply.
        self._authentication_required = "K_SERVICE" in os.environ
        self._request = Request()
        self._credentials: dict[str, IDTokenCredentials] = {}

    # ====================== QUERYING ====================== #

    def fetch_token(self, audience: str) -> str | None:
        if not self._authentication_required:
            return None

        credentials = self._credentials.get(audience)
        if credentials is None:
            credentials = IDTokenCredentials(self._request, target_audience=audience)
            self._credentials[audience] = credentials

        if not credentials.valid:
            credentials.refresh(self._request)

        return credentials.token

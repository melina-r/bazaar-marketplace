import os

from google.auth.compute_engine import IDTokenCredentials
from google.auth.transport.requests import Request

from app.api.config.environment_configuration import environment_configuration


class GoogleIdTokenProvider:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self) -> None:
        # Cloud Run sets K_SERVICE on every revision; its absence means we
        # are running locally or in tests and outbound auth does not apply.
        self._authentication_required = "K_SERVICE" in os.environ
        self._request = Request()
        self._credentials: dict[str, IDTokenCredentials] = {}

    # ====================== QUERYING ====================== #

    def fetch_token(self) -> str | None:
        if not self._authentication_required:
            return None
        audience = environment_configuration.orders_service_base_url
        credentials = self._credentials.get(audience)
        if credentials is None:
            # use_metadata_identity_endpoint=True asks the Cloud Run metadata
            # server for the ID token directly, avoiding the IAM signBlob API
            # (which would require roles/iam.serviceAccountTokenCreator).
            credentials = IDTokenCredentials(
                self._request,
                target_audience=audience,
                use_metadata_identity_endpoint=True,
            )
            self._credentials[audience] = credentials

        if not credentials.valid:
            credentials.refresh(self._request)

        return credentials.token

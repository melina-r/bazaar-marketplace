from http import HTTPStatus

import httpx

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.products_service_unavailable_error import ProductsServiceUnavailableError
from app.services.models.user import User


class HttpProductsClient:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        base_url: str,
        timeout_seconds: float,
        id_token_provider: GoogleIdTokenProvider,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._id_token_provider = id_token_provider

    # ====================== MANAGING ====================== #

    def block_user_products(self, user: User, target_user_profile_id: int) -> None:
        url = f"{self._base_url}/internal/user-profiles/{target_user_profile_id}/block"
        self._post(user, url)

    def activate_user_products(self, user: User, target_user_profile_id: int) -> None:
        url = f"{self._base_url}/internal/user-profiles/{target_user_profile_id}/activate"
        self._post(user, url)

    # ====================== PRIVATE - REQUESTS ====================== #

    def _post(self, user: User, url: str) -> None:
        try:
            response = httpx.post(
                url,
                headers=self._request_headers(user),
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError as exc:
            raise ProductsServiceUnavailableError(
                f"Could not reach products service at '{url}': {exc}"
            ) from exc

        if response.status_code == HTTPStatus.NOT_FOUND:
            raise NotFoundError(f"Products service resource not found at '{url}'")

        if response.is_error:
            raise ProductsServiceUnavailableError(
                f"Products service returned status {response.status_code} for '{url}'"
            )

    # ====================== PRIVATE - HEADERS ====================== #

    def _request_headers(self, user: User) -> dict[str, str]:
        headers = {
            "X-User-ID": user.user_id(),
            # The admin endpoints on the products service don't use profile_id
            # for permission checks, but the header is required by the gateway
            # contract. Reuse the user_id as a stable placeholder.
            "X-User-Profile-ID": user.user_id(),
            "X-User-Role": str(user.role()),
        }
        try:
            token = self._id_token_provider.fetch_token(self._base_url)
        except Exception as exc:
            raise ProductsServiceUnavailableError(
                f"Could not obtain auth token for products service: {exc}"
            ) from exc
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        return headers

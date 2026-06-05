import httpx

from app.clients.auth_headers import authorize
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.models.user_profile import UserProfile
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.service_unavailable_error import ServiceUnavailableError


class ProfilesClient:
    def __init__(
        self,
        base_url: str,
        timeout_seconds: float,
        id_token_provider: GoogleIdTokenProvider,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._id_token_provider = id_token_provider

    def get_user_profile(self, buyer_id: str) -> UserProfile:
        url = f"{self._base_url}/user-profiles/{buyer_id}"
        try:
            response = httpx.get(
                url,
                headers=authorize(self._id_token_provider, self._base_url, {}, "profiles service"),
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError as exc:
            raise ServiceUnavailableError(f"Could not reach profiles service: {exc}") from exc

        if response.status_code == 404:
            raise NotFoundError(f"Buyer profile {buyer_id} not found")

        if response.is_error:
            raise ServiceUnavailableError(
                f"Profiles service returned status {response.status_code}"
            )

        data = response.json()["data"]
        return UserProfile(
            first_name=data["firstName"],
            last_name=data["lastName"],
        )

import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.profiles_client import ProfilesClient
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.services.models.user import User
from app.services.models.user_role import UserRole


class TestProfilesClient:
    # ====================== SET UP ====================== #

    _BASE_URL = "http://profiles-service:8080"
    _BUYER_ID = "42"
    _PROFILE_URL = f"{_BASE_URL}/user-profiles/{_BUYER_ID}"

    def _client(self) -> ProfilesClient:
        return ProfilesClient(
            base_url=self._BASE_URL,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )

    def _user(self) -> User:
        return User("firebase-uid-1", "45", UserRole.CUSTOMER)

    def _profile_response(self, first_name: str = "Juan", last_name: str = "Pérez") -> dict:
        return {"data": {"username": "juanperez", "firstName": first_name, "lastName": last_name}}

    # ====================== TESTS - get_user_profile ====================== #

    def test_get_user_profile_sends_correct_request(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(
            url=self._PROFILE_URL,
            method="GET",
            status_code=200,
            json=self._profile_response(),
        )

        self._client().get_user_profile(self._user(), buyer_id=self._BUYER_ID)

        request = httpx_mock.get_requests(url=self._PROFILE_URL, method="GET")[0]
        assert str(request.url) == self._PROFILE_URL
        assert request.headers["X-User-ID"] == "firebase-uid-1"
        assert request.headers["X-User-Profile-ID"] == "45"
        assert request.headers["X-User-Role"] == str(UserRole.CUSTOMER)

    def test_get_user_profile_parses_response(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(
            url=self._PROFILE_URL,
            method="GET",
            status_code=200,
            json=self._profile_response(first_name="María", last_name="González"),
        )

        profile = self._client().get_user_profile(self._user(), buyer_id=self._BUYER_ID)

        assert profile.first_name() == "María"
        assert profile.last_name() == "González"
        assert profile.full_name() == "María González"

    def test_get_user_profile_raises_not_found_on_404(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(url=self._PROFILE_URL, method="GET", status_code=404)

        with pytest.raises(NotFoundError, match=f"Buyer profile {self._BUYER_ID} not found"):
            self._client().get_user_profile(self._user(), buyer_id=self._BUYER_ID)

    def test_get_user_profile_raises_service_unavailable_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"), url=self._PROFILE_URL, method="GET"
        )

        with pytest.raises(ServiceUnavailableError, match="Could not reach profiles service"):
            self._client().get_user_profile(self._user(), buyer_id=self._BUYER_ID)

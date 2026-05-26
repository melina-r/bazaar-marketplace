import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.products_client import HttpProductsClient
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.products_service_unavailable_error import ProductsServiceUnavailableError
from app.services.models.user import User
from app.services.models.user_role import UserRole


@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")
class TestHttpProductsClient:
    # ====================== ACCESSING ====================== #

    _BASE_URL = "http://bazaar-products-api:8080"

    def _admin_user(self) -> User:
        return User("admin_user_id", UserRole.ADMIN)  # type: ignore[call-arg]

    def _client(self) -> HttpProductsClient:
        return HttpProductsClient(
            base_url=self._BASE_URL,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )

    def _block_url(self, target_user_profile_id: int) -> str:
        return f"{self._BASE_URL}/internal/user-profiles/{target_user_profile_id}/block"

    def _activate_url(self, target_user_profile_id: int) -> str:
        return f"{self._BASE_URL}/internal/user-profiles/{target_user_profile_id}/activate"

    # ====================== TESTS - BLOCK ====================== #

    def test_block_user_products_posts_to_internal_block_endpoint(
        self, httpx_mock: HTTPXMock
    ) -> None:
        target_user_profile_id = 42
        httpx_mock.add_response(
            url=self._block_url(target_user_profile_id),
            method="POST",
            status_code=204,
        )

        self._client().block_user_products(self._admin_user(), target_user_profile_id)

        requests = httpx_mock.get_requests(
            url=self._block_url(target_user_profile_id),
            method="POST",
        )
        assert len(requests) == 1

    def test_block_user_products_sends_gateway_headers(self, httpx_mock: HTTPXMock) -> None:
        target_user_profile_id = 7
        httpx_mock.add_response(
            url=self._block_url(target_user_profile_id),
            method="POST",
            status_code=204,
        )

        self._client().block_user_products(self._admin_user(), target_user_profile_id)

        request = httpx_mock.get_requests(
            url=self._block_url(target_user_profile_id),
            method="POST",
        )[0]
        assert request.headers["X-User-ID"] == "admin_user_id"
        assert request.headers["X-User-Profile-ID"] == "admin_user_id"
        assert request.headers["X-User-Role"] == UserRole.ADMIN

    def test_block_user_products_raises_not_found_on_404(self, httpx_mock: HTTPXMock) -> None:
        target_user_profile_id = 99
        httpx_mock.add_response(
            url=self._block_url(target_user_profile_id),
            method="POST",
            status_code=404,
        )

        with pytest.raises(NotFoundError):
            self._client().block_user_products(self._admin_user(), target_user_profile_id)

    def test_block_user_products_raises_unavailable_on_5xx(self, httpx_mock: HTTPXMock) -> None:
        target_user_profile_id = 1
        httpx_mock.add_response(
            url=self._block_url(target_user_profile_id),
            method="POST",
            status_code=500,
        )

        with pytest.raises(ProductsServiceUnavailableError) as exc_info:
            self._client().block_user_products(self._admin_user(), target_user_profile_id)

        assert "500" in exc_info.value.detail

    def test_block_user_products_raises_unavailable_on_network_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        target_user_profile_id = 1
        httpx_mock.add_exception(
            exception=httpx.ConnectError("connection refused"),
            url=self._block_url(target_user_profile_id),
            method="POST",
        )

        with pytest.raises(ProductsServiceUnavailableError):
            self._client().block_user_products(self._admin_user(), target_user_profile_id)

    # ====================== TESTS - ACTIVATE ====================== #

    def test_activate_user_products_posts_to_internal_activate_endpoint(
        self, httpx_mock: HTTPXMock
    ) -> None:
        target_user_profile_id = 42
        httpx_mock.add_response(
            url=self._activate_url(target_user_profile_id),
            method="POST",
            status_code=204,
        )

        self._client().activate_user_products(self._admin_user(), target_user_profile_id)

        requests = httpx_mock.get_requests(
            url=self._activate_url(target_user_profile_id),
            method="POST",
        )
        assert len(requests) == 1

    def test_activate_user_products_sends_gateway_headers(self, httpx_mock: HTTPXMock) -> None:
        target_user_profile_id = 7
        httpx_mock.add_response(
            url=self._activate_url(target_user_profile_id),
            method="POST",
            status_code=204,
        )

        self._client().activate_user_products(self._admin_user(), target_user_profile_id)

        request = httpx_mock.get_requests(
            url=self._activate_url(target_user_profile_id),
            method="POST",
        )[0]
        assert request.headers["X-User-ID"] == "admin_user_id"
        assert request.headers["X-User-Profile-ID"] == "admin_user_id"
        assert request.headers["X-User-Role"] == UserRole.ADMIN

    def test_activate_user_products_raises_not_found_on_404(self, httpx_mock: HTTPXMock) -> None:
        target_user_profile_id = 99
        httpx_mock.add_response(
            url=self._activate_url(target_user_profile_id),
            method="POST",
            status_code=404,
        )

        with pytest.raises(NotFoundError):
            self._client().activate_user_products(self._admin_user(), target_user_profile_id)

    def test_activate_user_products_raises_unavailable_on_5xx(self, httpx_mock: HTTPXMock) -> None:
        target_user_profile_id = 1
        httpx_mock.add_response(
            url=self._activate_url(target_user_profile_id),
            method="POST",
            status_code=503,
        )

        with pytest.raises(ProductsServiceUnavailableError) as exc_info:
            self._client().activate_user_products(self._admin_user(), target_user_profile_id)

        assert "503" in exc_info.value.detail

    def test_activate_user_products_raises_unavailable_on_network_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        target_user_profile_id = 1
        httpx_mock.add_exception(
            exception=httpx.ConnectError("connection refused"),
            url=self._activate_url(target_user_profile_id),
            method="POST",
        )

        with pytest.raises(ProductsServiceUnavailableError):
            self._client().activate_user_products(self._admin_user(), target_user_profile_id)

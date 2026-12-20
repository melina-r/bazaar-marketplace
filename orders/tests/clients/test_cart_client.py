import re

import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.clients.cart_client import CartClient
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.services.models.user import User
from app.services.models.user_role import UserRole


class TestCartClient:
    # ====================== SET UP ====================== #

    _BASE_URL = "http://cart-service:8080"

    def _profile_id(self) -> str:
        return "profile-123"

    def _buyer(self) -> User:
        return User("firebase-uid-1", self._profile_id(), UserRole.CUSTOMER)

    def _client(self) -> CartClient:
        return CartClient(
            base_url=self._BASE_URL,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )

    def _cart_url(self) -> str:
        return f"{self._BASE_URL}/carts/me"

    def _clear_cart_url_pattern(self) -> re.Pattern:
        return re.compile(rf"{self._BASE_URL}/internal/carts/[^/]+")

    def _item_response(self, product_id: str = "7", quantity: int = 2) -> dict:
        return {
            "id": "cart-item-1",
            "userProfileId": self._profile_id(),
            "productId": product_id,
            "sellerId": "seller-1",
            "quantity": quantity,
            "title": "Running shoes",
            "unitPrice": 150.0,
            "lineTotal": 300.0,
            "imageUris": [],
            "stock": 10,
            "status": "active",
            "createdAt": "2026-01-01T00:00:00",
            "updatedAt": "2026-01-01T00:00:00",
        }

    # ====================== TESTS - get_cart ====================== #

    def test_get_cart_sends_get_request_with_correct_url_and_buyer_headers(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._cart_url(), method="GET", json={"data": [], "total": 0.0})

        self._client().get_cart(self._buyer())

        request = httpx_mock.get_requests(url=self._cart_url(), method="GET")[0]
        assert str(request.url) == self._cart_url()
        assert request.headers["X-User-Profile-ID"] == self._profile_id()
        assert request.headers["X-User-Role"] == UserRole.CUSTOMER
        assert request.headers["X-User-ID"] == "firebase-uid-1"

    def test_get_cart_returns_all_item_fields_correctly_parsed(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(
            url=self._cart_url(),
            method="GET",
            json={"data": [self._item_response(product_id="7", quantity=3)], "total": 450.0},
        )

        items = self._client().get_cart(self._buyer())

        assert len(items) == 1
        item = items[0]
        assert item.product_id() == "7"
        assert item.seller_id() == "seller-1"
        assert item.title() == "Running shoes"
        assert item.quantity() == 3
        assert item.unit_price() == 150.0

    def test_get_cart_returns_empty_list_when_cart_is_empty(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(url=self._cart_url(), method="GET", json={"data": [], "total": 0.0})

        assert self._client().get_cart(self._buyer()) == []

    def test_get_cart_raises_service_unavailable_on_500(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(url=self._cart_url(), method="GET", status_code=500)

        with pytest.raises(ServiceUnavailableError, match="Cart service returned status 500"):
            self._client().get_cart(self._buyer())

    def test_get_cart_raises_service_unavailable_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"), url=self._cart_url(), method="GET"
        )

        with pytest.raises(ServiceUnavailableError, match="Could not reach cart service"):
            self._client().get_cart(self._buyer())

    # ====================== TESTS - clear_cart_for_buyer ====================== #

    def test_clear_cart_for_buyer_sends_delete_request_with_profile_id_header(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._clear_cart_url_pattern(), method="DELETE", json={"data": [], "total": 0.0}
        )

        self._client().clear_cart_for_buyer(self._profile_id())

        request = httpx_mock.get_requests(url=self._clear_cart_url_pattern(), method="DELETE")[0]
        url_esperada = f"http://cart-service:8080/internal/carts/{self._profile_id()}"
        assert str(request.url) == url_esperada

    def test_clear_cart_for_buyer_raises_service_unavailable_on_500(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._clear_cart_url_pattern(), method="DELETE", status_code=500
        )

        with pytest.raises(ServiceUnavailableError, match="Cart service returned status 500"):
            self._client().clear_cart_for_buyer(self._profile_id())

    def test_clear_cart_for_buyer_raises_service_unavailable_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"),
            url=self._clear_cart_url_pattern(),
            method="DELETE",
        )

        with pytest.raises(ServiceUnavailableError, match="Could not reach cart service"):
            self._client().clear_cart_for_buyer(self._profile_id())

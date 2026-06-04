import json

import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.payments_client import PaymentsClient
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.services.models.user import User
from app.services.models.user_role import UserRole


class TestPaymentsClient:
    # ====================== SET UP ====================== #

    _BASE_URL = "http://payments-service:8080"
    _SESSION_URL = f"{_BASE_URL}/payments/checkout-session"
    _PAYMENT_URL = "https://checkout.stripe.com/pay/test_abc123"

    def _profile_id(self) -> str:
        return "profile-123"

    def _buyer(self) -> User:
        return User("firebase-uid-1", self._profile_id(), UserRole.CUSTOMER)

    def _client(self) -> PaymentsClient:
        return PaymentsClient(
            base_url=self._BASE_URL,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )

    def _success_response(self, payment_url: str = _PAYMENT_URL) -> dict:
        return {"paymentUrl": payment_url}

    # ====================== TESTS - create_checkout_session ====================== #

    def test_create_checkout_session_sends_post_with_exact_body_and_buyer_headers(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._SESSION_URL,
            method="POST",
            status_code=201,
            json=self._success_response(),
        )

        self._client().create_checkout_session(
            order_id=42,
            amount=150.50,
            success_url="https://app.bazaar.com/success",
            cancel_url="https://app.bazaar.com/cancel",
            user=self._buyer(),
        )

        request = httpx_mock.get_requests(url=self._SESSION_URL, method="POST")[0]
        assert str(request.url) == self._SESSION_URL
        assert json.loads(request.content) == {
            "orderId": "42",
            "amount": 150.50,
            "description": "Bazaar order #42",
            "successUrl": "https://app.bazaar.com/success",
            "cancelUrl": "https://app.bazaar.com/cancel",
        }
        assert request.headers["X-User-Profile-ID"] == self._profile_id()
        assert request.headers["X-User-Role"] == UserRole.CUSTOMER
        assert request.headers["X-User-ID"] == "firebase-uid-1"

    def test_create_checkout_session_returns_payment_url_from_response(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._SESSION_URL,
            method="POST",
            status_code=201,
            json=self._success_response(self._PAYMENT_URL),
        )

        payment_link = self._client().create_checkout_session(
            order_id=42,
            amount=300.0,
            success_url="https://app.bazaar.com/success",
            cancel_url="https://app.bazaar.com/cancel",
            user=self._buyer(),
        )

        assert payment_link == self._PAYMENT_URL

    def test_create_checkout_session_raises_service_unavailable_on_500(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._SESSION_URL, method="POST", status_code=500)

        with pytest.raises(ServiceUnavailableError, match="Payments service returned status 500"):
            self._client().create_checkout_session(
                order_id=42,
                amount=300.0,
                success_url="https://app.bazaar.com/success",
                cancel_url="https://app.bazaar.com/cancel",
                user=self._buyer(),
            )

    def test_create_checkout_session_raises_service_unavailable_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"), url=self._SESSION_URL, method="POST"
        )

        with pytest.raises(ServiceUnavailableError, match="Could not reach payments service"):
            self._client().create_checkout_session(
                order_id=42,
                amount=300.0,
                success_url="https://app.bazaar.com/success",
                cancel_url="https://app.bazaar.com/cancel",
                user=self._buyer(),
            )

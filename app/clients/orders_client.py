from http import HTTPStatus
from typing import Any

import httpx

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.models.order import Order
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.orders_service_unavailable_error import OrdersServiceUnavailableError
from app.services.models.user import User


class HttpOrdersClient:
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

    # ====================== QUERYING ====================== #

    def get_order(self, user: User, order_id: str) -> Order:
        url = f"{self._base_url}/orders/{order_id}"
        try:
            response = httpx.get(
                url,
                headers=self._request_headers(user),
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError as exc:
            raise OrdersServiceUnavailableError(
                f"Could not reach orders service at '{url}': {exc}"
            ) from exc

        if response.status_code == HTTPStatus.NOT_FOUND:
            raise NotFoundError(f"Order '{order_id}' not found")

        if response.is_error:
            raise OrdersServiceUnavailableError(
                f"Orders service returned status {response.status_code} for '{url}'"
            )

        return self._parse_order(response.json())

    # ====================== PRIVATE - HEADERS ====================== #

    def _request_headers(self, user: User) -> dict[str, str]:
        headers = {
            "X-User-ID": user.user_id,
            "X-User-Profile-ID": user.profile_id,
            "X-User-Role": str(user.role),
        }
        try:
            token = self._id_token_provider.fetch_token(self._base_url)
        except Exception as exc:
            raise OrdersServiceUnavailableError(
                f"Could not obtain auth token for orders service: {exc}"
            ) from exc
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        return headers

    # ====================== PRIVATE - PARSING ====================== #

    @staticmethod
    def _parse_order(body: dict[str, Any]) -> Order:
        return Order(
            id=str(body["id"]),
            buyer_id=str(body["buyerId"]),
            status=str(body["status"]),
        )

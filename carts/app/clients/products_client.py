from http import HTTPStatus
from typing import Any

import httpx

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.models.product import Product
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

    # ====================== QUERYING ====================== #

    def get_product(self, user: User, product_id: str) -> Product:
        url = f"{self._base_url}/products/{product_id}"
        try:
            response = httpx.get(
                url,
                headers=self._request_headers(user),
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError as exc:
            raise ProductsServiceUnavailableError(
                f"Could not reach products service at '{url}': {exc}"
            ) from exc

        if response.status_code == HTTPStatus.NOT_FOUND:
            raise NotFoundError(f"Product '{product_id}' not found")

        if response.is_error:
            raise ProductsServiceUnavailableError(
                f"Products service returned status {response.status_code} for '{url}'"
            )

        return self._parse_product(response.json()["data"])

    def get_products(self, user: User, product_ids: list[str]) -> list[Product]:
        if not product_ids:
            return []

        url = f"{self._base_url}/products"
        try:
            response = httpx.get(
                url,
                params=[("ids", product_id) for product_id in product_ids],
                headers=self._request_headers(user),
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError as exc:
            raise ProductsServiceUnavailableError(
                f"Could not reach products service at '{url}': {exc}"
            ) from exc

        if response.is_error:
            raise ProductsServiceUnavailableError(
                f"Products service returned status {response.status_code} for '{url}'"
            )

        body = response.json()
        return [self._parse_product(item) for item in body["data"]]

    # ====================== PRIVATE - HEADERS ====================== #

    def _request_headers(self, user: User) -> dict[str, str]:
        headers = {
            "X-User-ID": user.user_id(),
            "X-User-Profile-ID": user.user_profile_id(),
            "X-User-Role": user.user_role(),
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

    # ====================== PRIVATE - PARSING ====================== #

    @staticmethod
    def _parse_product(body: dict[str, Any]) -> Product:
        return Product(
            id=str(body["id"]),
            seller_id=str(body["sellerId"]),
            title=body["title"],
            unit_price=float(body["unitPrice"]),
            image_uris=list(body["imageUris"]),
            stock=int(body["stock"]),
            status=str(body["status"]),
        )

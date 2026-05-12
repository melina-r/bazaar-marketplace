from typing import Any

import httpx

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.models.product import Product
from app.exceptions.products_service_unavailable_error import ProductsServiceUnavailableError
from app.logger.application_logger import application_logger
from app.services.models.user import User


class HttpProductsClient:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        base_url: str,
        timeout_seconds: float,
        id_token_provider: GoogleIdTokenProvider = None,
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
            application_logger.emit_error(
                "Failed to reach products service",
                {"url": url, "error": str(exc)},
            )
            raise ProductsServiceUnavailableError(
                f"Could not reach products service at '{url}': {exc}"
            ) from exc

        if response.is_error:
            application_logger.emit_error(
                "Products service returned error status",
                {
                    "url": url,
                    "status_code": response.status_code,
                    "response_body": response.text,
                },
            )
            raise ProductsServiceUnavailableError(
                f"Products service returned status {response.status_code} for '{url}'"
            )

        try:
            body = response.json()
            products = [self._parse_product(item) for item in body["data"]]
            application_logger.emit_debug(
                f"Successfully parsed {len(products)} products",
                {"product_ids": [p.id for p in products]},
            )
            return products
        except (KeyError, ValueError) as exc:
            application_logger.emit_error(
                "Failed to parse products response",
                {"url": url, "error": str(exc), "response_body": response.text},
            )
            raise ProductsServiceUnavailableError(
                f"Failed to parse products service response: {exc}"
            ) from exc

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
        try:
            return Product(
                id=str(body["id"]),
                title=body["title"],
                unit_price=float(body["unitPrice"]),
                image_uris=list(body["imageUris"]),
                stock=int(body["stock"]),
                status=str(body["status"]),
            )
        except KeyError as exc:
            application_logger.emit_error(
                f"Missing required field in product response: {exc}",
                {"available_fields": list(body.keys()), "missing_field": str(exc)},
            )
            raise ProductsServiceUnavailableError(
                f"Products service returned invalid response: missing field {exc}"
            ) from exc
        except (ValueError, TypeError) as exc:
            application_logger.emit_error(
                f"Invalid field type in product response: {exc}",
                {"error": str(exc), "body": str(body)},
            )
            raise ProductsServiceUnavailableError(
                f"Products service returned invalid response: {exc}"
            ) from exc

import re
from collections.abc import Generator

import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.api.config.environment_configuration import environment_configuration
from app.services.models.user_role import UserRole


class CartRouterTestBase:
    @pytest.fixture(autouse=True)
    def _setup_products_registry(self, httpx_mock: HTTPXMock) -> Generator[None, None, None]:
        self._products_registry: dict[str, dict] = {}

        def bulk_callback(request: httpx.Request) -> httpx.Response:
            ids = request.url.params.get_list("ids")
            data = [
                self._products_registry[product_id]
                for product_id in ids
                if product_id in self._products_registry
            ]
            return httpx.Response(status_code=200, json={"data": data})

        base = environment_configuration.products_service_url.rstrip("/")
        httpx_mock.add_callback(
            bulk_callback,
            url=re.compile(rf"^{re.escape(base)}/products\?.*$"),
            method="GET",
            is_reusable=True,
            is_optional=True,
        )
        yield

    def _user_id(self) -> str:
        return "firebase-uid-test"

    def _user_profile_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _customer_headers(self) -> dict:
        return {
            "X-User-ID": self._user_id(),
            "X-User-Profile-ID": self._user_profile_id(),
            "X-User-Role": self._role(),
        }

    def _another_customer_headers(self) -> dict:
        return {
            "X-User-ID": "another-firebase-uid",
            "X-User-Profile-ID": "jtyj812a1692b3c4d5e6f7g8h9i0",
            "X-User-Role": self._role(),
        }

    def _customer_headers_without_user_id(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-ID"]
        return headers

    def _customer_headers_without_user_profile_id(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-Profile-ID"]
        return headers

    def _customer_headers_without_user_role(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-Role"]
        return headers

    def _item_payload(
        self,
        product_id: str = "product-1",
        quantity: int = 1,
    ) -> dict:
        return {
            "productId": product_id,
            "quantity": quantity,
        }

    def _product_url(self, product_id: str) -> str:
        return f"{environment_configuration.products_service_url}/products/{product_id}"

    def _product_body(
        self,
        product_id: str,
        stock: int,
        title: str | None = None,
        unit_price: float = 10.0,
        image_uris: list[str] | None = None,
        status: str = "active",
        seller_id: str | None = None,
    ) -> dict:
        return {
            "id": product_id,
            "sellerId": seller_id if seller_id is not None else f"seller-{product_id}",
            "title": title if title is not None else f"Title {product_id}",
            "unitPrice": unit_price,
            "imageUris": image_uris if image_uris is not None else [f"http://img/{product_id}.jpg"],
            "stock": stock,
            "status": status,
        }

    def _mock_product_stock(
        self,
        httpx_mock: HTTPXMock,
        product_id: str,
        stock: int,
        status: str = "active",
        is_reusable: bool = True,
    ) -> None:
        body = self._product_body(product_id, stock, status=status)
        self._products_registry[product_id] = body
        httpx_mock.add_response(
            url=self._product_url(product_id),
            json={"data": body},
            is_reusable=is_reusable,
        )

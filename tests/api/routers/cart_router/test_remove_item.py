from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from .base import CartRouterTestBase


class TestRemoveItem(CartRouterTestBase):
    def test_remove_item_successfully(self, api_client: TestClient, httpx_mock: HTTPXMock) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)
        self._mock_product_stock(httpx_mock, "product-2", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )
        api_client.post(
            "/carts/me/items",
            json=self._item_payload(product_id="product-2"),
            headers=self._customer_headers(),
        )

        response = api_client.delete(
            "/carts/me/items/product-1",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert {item["productId"] for item in items} == {"product-2"}

    def test_remove_item_not_found(self, api_client: TestClient, httpx_mock: HTTPXMock) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.delete(
            "/carts/me/items/missing",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND

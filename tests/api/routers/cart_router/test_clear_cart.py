from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from .base import CartRouterTestBase


class TestClearCart(CartRouterTestBase):
    def test_clear_cart_successfully(self, api_client: TestClient, httpx_mock: HTTPXMock) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.delete("/carts/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_clear_cart_when_empty(self, api_client: TestClient) -> None:
        response = api_client.delete("/carts/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

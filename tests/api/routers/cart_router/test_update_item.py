from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from tests.conftest import APPLICATION_URL

from .base import CartRouterTestBase


class TestUpdateItem(CartRouterTestBase):
    def test_update_item_quantity_successfully(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 5},
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/carts/me/items/product-1"
        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert items[0]["quantity"] == 5

    def test_update_item_quantity_not_found(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.put(
            "/carts/me/items/non-existing",
            json={"quantity": 5},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert "non-existing" in response.json()["detail"]

    def test_update_item_quantity_invalid_quantity(self, api_client: TestClient) -> None:
        response = api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 0},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_update_item_quantity_at_stock_limit_succeeds(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=5)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=1),
            headers=self._customer_headers(),
        )

        response = api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 5},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert items[0]["quantity"] == 5

    def test_update_item_quantity_exceeding_stock_returns_409(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=3)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=1),
            headers=self._customer_headers(),
        )

        response = api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 5},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        body = response.json()
        assert "available 3" in body["detail"]
        assert "requested 5" in body["detail"]

    def test_update_item_quantity_does_not_persist_when_stock_insufficient(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=3)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=2),
            headers=self._customer_headers(),
        )

        api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 10},
            headers=self._customer_headers(),
        )

        cart = api_client.get("/carts/me", headers=self._customer_headers()).json()
        assert cart["data"][0]["quantity"] == 2

    def test_update_item_quantity_when_product_paused_returns_404(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10, is_reusable=False)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        self._mock_product_stock(
            httpx_mock, "product-1", stock=10, status="paused", is_reusable=False
        )

        response = api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 5},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert "Product 'product-1' not found" in response.json()["detail"]

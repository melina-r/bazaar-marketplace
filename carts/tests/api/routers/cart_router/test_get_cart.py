from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from tests.conftest import APPLICATION_URL

from .base import CartRouterTestBase


class TestGetCart(CartRouterTestBase):
    def test_get_my_cart_with_items(self, api_client: TestClient, httpx_mock: HTTPXMock) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.get("/carts/me", headers=self._customer_headers())

        assert response.url == f"{APPLICATION_URL}/carts/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["userProfileId"] == self._user_profile_id()
        assert items[0]["sellerId"] == "seller-product-1"
        assert items[0]["title"] == "Title product-1"
        assert items[0]["unitPrice"] == 10.0
        assert items[0]["imageUris"] == ["http://img/product-1.jpg"]

    def test_get_my_cart_persists_across_sessions(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=2),
            headers=self._customer_headers(),
        )

        # Simulate a new session by issuing a fresh GET. Cart persists in MongoDB,
        # so the new request must still see the previously added items.
        response = api_client.get("/carts/me", headers=self._customer_headers())

        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["productId"] == "product-1"
        assert items[0]["quantity"] == 2

    def test_get_my_cart_empty(self, api_client: TestClient) -> None:
        response = api_client.get("/carts/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_get_my_cart_exposes_paused_product_status(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        self._products_registry["product-1"]["status"] = "paused"

        response = api_client.get("/carts/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["productId"] == "product-1"
        assert items[0]["status"] == "paused"
        assert items[0]["stock"] == 10

    def test_get_my_cart_exposes_active_product_status(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.get("/carts/me", headers=self._customer_headers())

        items = response.json()["data"]
        assert items[0]["status"] == "active"
        assert items[0]["stock"] == 10

    def test_get_my_cart_exposes_zero_stock(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        self._products_registry["product-1"]["stock"] = 0

        response = api_client.get("/carts/me", headers=self._customer_headers())

        items = response.json()["data"]
        assert items[0]["stock"] == 0

    def test_get_my_cart_isolated_between_users(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.get("/carts/me", headers=self._another_customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_get_my_cart_missing_user_profile_id_header(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/carts/me", headers=self._customer_headers_without_user_profile_id()
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.json()["detail"] == "header -> X-User-Profile-ID: Field required"

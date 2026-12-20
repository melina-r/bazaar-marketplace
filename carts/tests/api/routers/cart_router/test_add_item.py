import httpx
from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from tests.conftest import APPLICATION_URL

from .base import CartRouterTestBase


class TestAddItem(CartRouterTestBase):
    def test_add_item_creates_line(self, api_client: TestClient, httpx_mock: HTTPXMock) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/carts/me/items"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["id"] is not None
        assert items[0]["userProfileId"] == self._user_profile_id()
        assert items[0]["productId"] == "product-1"
        assert items[0]["quantity"] == 1
        assert items[0]["title"] == "Title product-1"
        assert items[0]["unitPrice"] == 10.0
        assert items[0]["imageUris"] == ["http://img/product-1.jpg"]

    def test_add_item_appends_new_product(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)
        self._mock_product_stock(httpx_mock, "product-2", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )
        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(product_id="product-2"),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_201_CREATED
        items = response.json()["data"]
        assert len(items) == 2
        assert {item["productId"] for item in items} == {"product-1", "product-2"}

    def test_add_item_same_product_sums_quantity(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=2),
            headers=self._customer_headers(),
        )
        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=3),
            headers=self._customer_headers(),
        )

        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["quantity"] == 5

    def test_add_item_exceeding_stock_returns_409(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=2)

        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=5),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        body = response.json()
        assert "product-1" in body["detail"]
        assert "available 2" in body["detail"]
        assert "requested 5" in body["detail"]

    def test_add_item_repeat_respects_stock(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=5)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=3),
            headers=self._customer_headers(),
        )
        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=3),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_409_CONFLICT
        assert "available 5" in response.json()["detail"]

        cart_after = api_client.get("/carts/me", headers=self._customer_headers()).json()
        assert cart_after["data"][0]["quantity"] == 3

    def test_add_item_when_product_not_found_returns_404(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._product_url("product-1"),
            status_code=status.HTTP_404_NOT_FOUND,
        )

        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert "Product 'product-1' not found" in response.json()["detail"]

    def test_add_item_when_products_service_unreachable_returns_503(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"),
            url=self._product_url("product-1"),
        )

        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
        assert response.headers["Content-Type"] == "application/problem+json"

    def test_add_item_when_products_service_returns_500(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._product_url("product-1"),
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE

    def test_add_item_missing_product_id_returns_400(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/carts/me/items",
            json={"quantity": 1},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert "productId" in response.json()["detail"]

    def test_add_item_missing_user_profile_id_header(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers_without_user_profile_id(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Profile-ID: Field required",
            "instance": "/carts/me/items",
        }

    def test_add_item_missing_user_role_header(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers_without_user_role(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.json()["detail"] == "header -> X-User-Role: Field required"

    def test_add_item_when_product_paused_returns_404(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10, status="paused")

        response = api_client.post(
            "/carts/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert "Product 'product-1' not found" in response.json()["detail"]

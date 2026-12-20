from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from .base import CartRouterTestBase


class TestTotals(CartRouterTestBase):
    def test_get_my_cart_returns_line_total_and_total(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)
        self._mock_product_stock(httpx_mock, "product-2", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=3),
            headers=self._customer_headers(),
        )
        api_client.post(
            "/carts/me/items",
            json=self._item_payload(product_id="product-2", quantity=2),
            headers=self._customer_headers(),
        )

        response = api_client.get("/carts/me", headers=self._customer_headers())

        body = response.json()
        line_totals = {item["productId"]: item["lineTotal"] for item in body["data"]}
        assert line_totals == {"product-1": 30.0, "product-2": 20.0}
        assert body["total"] == 50.0

    def test_get_my_cart_empty_has_zero_total(self, api_client: TestClient) -> None:
        response = api_client.get("/carts/me", headers=self._customer_headers())

        body = response.json()
        assert body["data"] == []
        assert body["total"] == 0.0

    def test_update_item_quantity_recalculates_total(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=2),
            headers=self._customer_headers(),
        )

        before = api_client.get("/carts/me", headers=self._customer_headers()).json()
        assert before["total"] == 20.0

        response = api_client.put(
            "/carts/me/items/product-1",
            json={"quantity": 6},
            headers=self._customer_headers(),
        )

        body = response.json()
        assert body["data"][0]["quantity"] == 6
        assert body["data"][0]["lineTotal"] == 60.0
        assert body["total"] == 60.0

    def test_remove_item_recalculates_total(
        self, api_client: TestClient, httpx_mock: HTTPXMock
    ) -> None:
        self._mock_product_stock(httpx_mock, "product-1", stock=10)
        self._mock_product_stock(httpx_mock, "product-2", stock=10)

        api_client.post(
            "/carts/me/items",
            json=self._item_payload(quantity=3),
            headers=self._customer_headers(),
        )
        api_client.post(
            "/carts/me/items",
            json=self._item_payload(product_id="product-2", quantity=2),
            headers=self._customer_headers(),
        )

        response = api_client.delete(
            "/carts/me/items/product-1",
            headers=self._customer_headers(),
        )

        body = response.json()
        assert {item["productId"] for item in body["data"]} == {"product-2"}
        assert body["total"] == 20.0

from fastapi import status
from fastapi.testclient import TestClient

from tests.conftest import APPLICATION_URL

from .base import WishlistRouterTestBase


class TestAddItem(WishlistRouterTestBase):
    def test_add_item_creates_wishlist_item(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/wishlists/me/items"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["id"] is not None
        assert items[0]["userId"] == self._user_id()
        assert items[0]["productId"] == "product-1"

    def test_add_item_appends_new_product(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )
        response = api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(product_id="product-2"),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_201_CREATED
        items = response.json()["data"]
        assert len(items) == 2
        assert {item["productId"] for item in items} == {"product-1", "product-2"}

    def test_add_item_twice_is_idempotent(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(product_id="product-1"),
            headers=self._customer_headers(),
        )
        response = api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(product_id="product-1"),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_201_CREATED
        items = response.json()["data"]
        product_ids = [item["productId"] for item in items]
        assert product_ids.count("product-1") == 1

    def test_add_item_missing_product_id_returns_400(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/wishlists/me/items",
            json={},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert "productId" in response.json()["detail"]

    def test_add_item_missing_user_id_header(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers_without_user_id(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert "X-User-ID" in response.json()["detail"]

    def test_add_item_missing_user_role_header(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers_without_user_role(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.json()["detail"] == "header -> X-User-Role: Field required"

from fastapi import status
from fastapi.testclient import TestClient

from .base import WishlistRouterTestBase


class TestRemoveItem(WishlistRouterTestBase):
    def test_remove_item_successfully(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(product_id="product-2"),
            headers=self._customer_headers(),
        )

        response = api_client.delete(
            "/wishlists/me/items/product-1",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert {item["productId"] for item in items} == {"product-2"}

    def test_remove_item_not_found(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.delete(
            "/wishlists/me/items/missing",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND

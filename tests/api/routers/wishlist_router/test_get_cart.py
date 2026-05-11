from fastapi import status
from fastapi.testclient import TestClient

from tests.conftest import APPLICATION_URL

from .base import WishlistRouterTestBase


class TestGetWishlist(WishlistRouterTestBase):
    def test_get_my_wishlist_with_items(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.get("/wishlists/me", headers=self._customer_headers())

        assert response.url == f"{APPLICATION_URL}/wishlists/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["userId"] == self._user_id()
        assert items[0]["productId"] == "product-1"

    def test_get_my_wishlist_persists_across_sessions(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        # Wishlist persists in database, new request should see same items
        response = api_client.get("/wishlists/me", headers=self._customer_headers())

        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["productId"] == "product-1"

    def test_get_my_wishlist_empty(self, api_client: TestClient) -> None:
        response = api_client.get("/wishlists/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_get_my_wishlist_isolated_between_users(self, api_client: TestClient) -> None:
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload(),
            headers=self._customer_headers(),
        )

        response = api_client.get("/wishlists/me", headers=self._another_customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_get_my_wishlist_missing_user_id_header(self, api_client: TestClient) -> None:
        response = api_client.get("/wishlists/me", headers=self._customer_headers_without_user_id())

        assert response.status_code == status.HTTP_400_BAD_REQUEST

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.json()["detail"] == "header -> X-User-ID: Field required"

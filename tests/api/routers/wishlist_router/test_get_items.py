from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from app.api.dependencies.products_client import get_products_service
from app.clients.models.product import Product
from app.exceptions.products_service_unavailable_error import ProductsServiceUnavailableError
from app.services.models.user import User

from .base import WishlistRouterTestBase


class FakeProductsService:
    def get_product(self, user: User, product_id: str) -> Product:
        return Product(
            id=product_id,
            title=f"Title {product_id}",
            unit_price=10.0,
            image_uris=[f"https://cdn.example.com/{product_id}.jpg"],
            stock=5,
            status="active",
        )

    def get_products(self, user: User, product_ids: list[str]) -> list[Product]:
        return [self.get_product(user, product_id) for product_id in product_ids]


class UnavailableProductsService(FakeProductsService):
    def get_products(self, user: User, product_ids: list[str]) -> list[Product]:
        raise ProductsServiceUnavailableError("products service unavailable")


class TestGetWishlistItems(WishlistRouterTestBase):
    def test_get_my_wishlist_items_with_data(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        app.dependency_overrides[get_products_service] = lambda: FakeProductsService()
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload("product-1"),
            headers=self._customer_headers(),
        )

        response = api_client.get(
            "/wishlists/me/items",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert len(items) == 1
        assert items[0]["userId"] == self._user_id()
        assert items[0]["productId"] == "product-1"

    def test_get_my_wishlist_items_empty(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        app.dependency_overrides[get_products_service] = lambda: FakeProductsService()

        response = api_client.get(
            "/wishlists/me/items",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_get_my_wishlist_items_missing_user_id_header(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/wishlists/me/items",
            headers=self._customer_headers_without_user_id(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "X-User-ID" in response.json()["detail"]

    def test_get_my_wishlist_items_products_service_unavailable(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        app.dependency_overrides[get_products_service] = lambda: UnavailableProductsService()
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload("product-1"),
            headers=self._customer_headers(),
        )

        response = api_client.get(
            "/wishlists/me/items",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json()["detail"] == "products service unavailable"

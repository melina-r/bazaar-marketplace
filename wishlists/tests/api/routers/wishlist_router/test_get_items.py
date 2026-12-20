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
    def test_get_my_wishlist_items_enriched_with_data(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        """Validar que GET /wishlists/me/items devuelve items enriquecidos
        con datos de productos."""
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

        item = items[0]
        # Validar campos básicos
        assert item["productId"] == "product-1"
        assert "id" in item
        assert isinstance(item["id"], str)

        # Validar campos enriquecidos
        assert item["title"] == "Title product-1"
        assert item["unitPrice"] == 10.0
        assert item["imageUris"] == ["https://cdn.example.com/product-1.jpg"]
        assert item["stock"] == 5
        assert item["status"] == "active"

    def test_get_my_wishlist_items_with_multiple_enriched_items(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        """Validar que GET /wishlists/me/items devuelve múltiples items enriquecidos."""
        app.dependency_overrides[get_products_service] = lambda: FakeProductsService()

        # Agregar múltiples items
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload("product-1"),
            headers=self._customer_headers(),
        )
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload("product-2"),
            headers=self._customer_headers(),
        )

        response = api_client.get(
            "/wishlists/me/items",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert len(items) == 2

        # Validar que cada item tiene todos los campos enriquecidos
        for idx, item in enumerate(items):
            product_id = f"product-{idx + 1}"
            assert item["productId"] == product_id
            assert item["title"] == f"Title {product_id}"
            assert item["unitPrice"] == 10.0
            assert item["stock"] == 5
            assert item["status"] == "active"
            assert isinstance(item["imageUris"], list)

    def test_get_my_wishlist_items_empty(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        """Validar que GET /wishlists/me/items devuelve lista vacía cuando no hay items."""
        app.dependency_overrides[get_products_service] = lambda: FakeProductsService()

        response = api_client.get(
            "/wishlists/me/items",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_get_my_wishlist_items_missing_user_id_header(self, api_client: TestClient) -> None:
        """Validar que falla sin header X-User-ID."""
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
        """Validar que falla con 503 cuando el servicio de productos no está disponible."""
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

    def test_get_my_wishlist_items_enriched_data_types(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        """Validar que los tipos de datos del item enriquecido son correctos."""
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
        item = response.json()["data"][0]

        # Validar tipos de datos
        assert isinstance(item["id"], str), "id debe ser string"
        assert isinstance(item["productId"], str), "productId debe ser string"
        assert isinstance(item["title"], str), "title debe ser string"
        assert isinstance(item["unitPrice"], (int, float)), "unitPrice debe ser float/int"
        assert isinstance(item["imageUris"], list), "imageUris debe ser list"
        assert all(isinstance(uri, str) for uri in item["imageUris"]), (
            "imageUris debe contener strings"
        )
        assert isinstance(item["stock"], int), "stock debe ser int"
        assert isinstance(item["status"], str), "status debe ser string"

    def test_get_my_wishlist_basic_items(
        self,
        api_client: TestClient,
        app: FastAPI,
    ) -> None:
        """Validar que GET /wishlists/me devuelve items básicos sin datos enriquecidos."""
        app.dependency_overrides[get_products_service] = lambda: FakeProductsService()
        api_client.post(
            "/wishlists/me/items",
            json=self._item_payload("product-1"),
            headers=self._customer_headers(),
        )

        response = api_client.get(
            "/wishlists/me",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        items = response.json()["data"]
        assert len(items) == 1

        item = items[0]
        # Validar que contiene solo campos básicos
        assert isinstance(item["id"], int), "id en GET /wishlists/me debe ser int"
        assert item["userId"] == self._user_id()
        assert item["productId"] == "product-1"
        assert "createdAt" in item
        assert "updatedAt" in item

        # Validar que NO contiene campos enriquecidos
        assert "title" not in item
        assert "unitPrice" not in item
        assert "imageUris" not in item
        assert "stock" not in item
        assert "status" not in item

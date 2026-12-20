from typing import Any

from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.product_category import ProductCategory
from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL


class TestAdminRouter:
    # ====================== ACCESSING ====================== #

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _user_profile_id(self) -> str:
        return "1"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _customer_headers(self) -> dict:
        return {
            "X-User-ID": self._user_id(),
            "X-User-Profile-ID": self._user_profile_id(),
            "X-User-Role": self._role(),
        }

    def _another_customer_headers(self) -> dict:
        return {
            "X-User-ID": "jtyj812a1692b3c4d5e6f7g8h9i0",
            "X-User-Profile-ID": "2",
            "X-User-Role": self._role(),
        }

    def _admin_headers(self) -> dict:
        return {
            "X-User-ID": "admin_user_id",
            "X-User-Profile-ID": "3",
            "X-User-Role": UserRole.ADMIN,
        }

    def _customer_headers_without_user_id(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-ID"]
        return headers

    def _customer_headers_without_user_role(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-Role"]
        return headers

    def _product_category(self) -> ProductCategory:
        return ProductCategory.ELECTRONICS

    def _another_product_category(self) -> ProductCategory:
        return ProductCategory.FASHION

    def _product_title(self) -> str:
        return "Smartphone"

    def _another_product_title(self) -> str:
        return "T-Shirt"

    def _product_description(self) -> str:
        return "A brand new smartphone with amazing features."

    def _another_product_description(self) -> str:
        return "A comfortable and stylish t-shirt made from high-quality materials."

    def _product_image_uris(self) -> list[str]:
        return [
            "https://fake-bucket.s3.amazonaws.com/products/image1.jpg",
            "https://fake-bucket.s3.amazonaws.com/products/image2.jpg",
        ]

    def _another_product_image_uris(self) -> list[str]:
        return ["http://example.com/image3.jpg", "http://example.com/image4.jpg"]

    def _image_files(self, count: int = 2) -> list[tuple[str, tuple[str, bytes, str]]]:
        return [
            ("images", (f"image{i}.jpg", b"fake-image-bytes", "image/jpeg"))
            for i in range(1, count + 1)
        ]

    def _post_new_product(
        self,
        api_client: TestClient,
        data_overrides: dict[str, Any] | None = None,
        *,
        headers: dict[str, str] | None = None,
        image_file_count: int = 2,
    ) -> Any:
        data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        if data_overrides:
            data.update(data_overrides)
        return api_client.post(
            "/products",
            data=data,
            files=self._image_files(image_file_count),
            headers=headers or self._customer_headers(),
        )

    def _product_unit_price(self) -> float:
        return 499.99

    def _another_product_unit_price(self) -> float:
        return 19.99

    def _product_stock(self) -> int:
        return 100

    def _another_product_stock(self) -> int:
        return 200

    # ====================== TESTS - BLOCK/ACTIVATE ====================== #

    def test_internal_block_user_successfully(self, api_client: TestClient) -> None:
        create_product_request_1 = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        create_product_request_2 = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "unitPrice": self._another_product_unit_price(),
            "initialStock": self._another_product_stock(),
        }

        self._post_new_product(
            api_client,
            create_product_request_1,
            headers=self._customer_headers(),
        )
        self._post_new_product(
            api_client,
            create_product_request_2,
            headers=self._customer_headers(),
        )

        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/block",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/internal/user-profiles/{self._user_profile_id()}/block"
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.headers["Content-Type"] == "application/json"

        assert response.content == b""

        response = api_client.get("/catalog")

        assert response.url == f"{APPLICATION_URL}/catalog"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 0,
                "totalPages": 0,
                "hasMore": False,
            },
        }

    def test_internal_activate_user_successfully(self, api_client: TestClient) -> None:
        self.test_internal_block_user_successfully(api_client)

        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/activate",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/internal/user-profiles/{self._user_profile_id()}/activate"
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.headers["Content-Type"] == "application/json"

        assert response.content == b""

        response = api_client.get("/catalog")

        assert response.url == f"{APPLICATION_URL}/catalog"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                response.json()["data"][0],
                response.json()["data"][1],
            ],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 2,
                "totalPages": 1,
                "hasMore": False,
            },
        }

    def test_internal_block_user_without_admin_permissions(self, api_client: TestClient) -> None:
        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/block",
            headers=self._customer_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/internal/user-profiles/{self._user_profile_id()}/block"
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": f"/internal/user-profiles/{self._user_profile_id()}/block",
        }

    def test_internal_activate_user_without_admin_permissions(self, api_client: TestClient) -> None:
        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/activate",
            headers=self._customer_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/internal/user-profiles/{self._user_profile_id()}/activate"
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": f"/internal/user-profiles/{self._user_profile_id()}/activate",
        }

    def test_internal_block_user_without_any_products(self, api_client: TestClient) -> None:
        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/block",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/internal/user-profiles/{self._user_profile_id()}/block"
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.headers["Content-Type"] == "application/json"

        assert response.content == b""

    # ====================== TESTS - STOCK LOCKS ====================== #

    def test_internal_lock_stock_successfully_and_is_idempotent(
        self, api_client: TestClient
    ) -> None:
        create_product_response = self._post_new_product(api_client)
        product_id = create_product_response.json()["data"]["id"]

        response = api_client.post(
            "/internal/products/stock-locks",
            json={
                "orderId": 42,
                "items": [{"productId": product_id, "quantity": 7}],
            },
        )

        assert response.url == f"{APPLICATION_URL}/internal/products/stock-locks"
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.headers["Content-Type"] == "application/json"
        assert response.content == b""

        response = api_client.post(
            "/internal/products/stock-locks",
            json={
                "orderId": 42,
                "items": [{"productId": product_id, "quantity": 7}],
            },
        )

        assert response.url == f"{APPLICATION_URL}/internal/products/stock-locks"
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.headers["Content-Type"] == "application/json"
        assert response.content == b""

        fetched_product_response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )
        assert fetched_product_response.status_code == status.HTTP_200_OK
        assert fetched_product_response.json()["data"]["stock"] == self._product_stock() - 7

    def test_internal_lock_stock_with_insufficient_stock(self, api_client: TestClient) -> None:
        create_product_response = self._post_new_product(api_client)
        product_id = create_product_response.json()["data"]["id"]

        response = api_client.post(
            "/internal/products/stock-locks",
            json={
                "orderId": 43,
                "items": [{"productId": product_id, "quantity": self._product_stock() + 1}],
            },
        )

        assert response.url == f"{APPLICATION_URL}/internal/products/stock-locks"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": f"Insufficient stock for product {product_id}",
            "instance": "/internal/products/stock-locks",
        }

        fetched_product_response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )
        assert fetched_product_response.status_code == status.HTTP_200_OK
        assert fetched_product_response.json()["data"]["stock"] == self._product_stock()

    def test_internal_release_stock_returns_404_when_lock_does_not_exist(
        self, api_client: TestClient
    ) -> None:
        response = api_client.delete("/internal/products/stock-locks/9999")

        assert response.url == f"{APPLICATION_URL}/internal/products/stock-locks/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Stock lock for order '9999' not found",
            "instance": "/internal/products/stock-locks/9999",
        }

from typing import Any

from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL


class TestProductRouter:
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

    def _image_files(self, count: int = 2) -> list:
        return [
            ("images", (f"image{i}.jpg", b"fake-image-bytes", "image/jpeg"))
            for i in range(1, count + 1)
        ]

    def _product_unit_price(self) -> float:
        return 499.99

    def _another_product_unit_price(self) -> float:
        return 19.99

    def _product_stock(self) -> int:
        return 100

    def _another_product_stock(self) -> int:
        return 200

    def _admin_headers(self) -> dict:
        return {
            "X-User-ID": "admin_user_id",
            "X-User-Profile-ID": "3",
            "X-User-Role": UserRole.ADMIN,
        }

    def _block_product(self, api_client: TestClient, product_id: int) -> None:
        response = api_client.put(
            f"/admin/products/{product_id}",
            json={
                "category": str(self._product_category()),
                "title": self._product_title(),
                "description": self._product_description(),
                "imageUris": self._product_image_uris(),
                "unitPrice": self._product_unit_price(),
                "stock": self._product_stock(),
                "status": str(ProductStatus.ACTIVE),
                "adminStatus": str(ProductAdminStatus.BLOCKED),
            },
            headers=self._admin_headers(),
        )
        assert response.status_code == status.HTTP_200_OK

    def _unblock_product(self, api_client: TestClient, product_id: int) -> None:
        response = api_client.put(
            f"/admin/products/{product_id}",
            json={
                "category": str(self._product_category()),
                "title": self._product_title(),
                "description": self._product_description(),
                "imageUris": self._product_image_uris(),
                "unitPrice": self._product_unit_price(),
                "stock": self._product_stock(),
                "status": str(ProductStatus.ACTIVE),
                "adminStatus": str(ProductAdminStatus.ALLOWED),
            },
            headers=self._admin_headers(),
        )
        assert response.status_code == status.HTTP_200_OK

    def _block_seller(self, api_client: TestClient) -> None:
        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/block",
            headers=self._admin_headers(),
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT

    def _activate_seller(self, api_client: TestClient) -> None:
        response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/activate",
            headers=self._admin_headers(),
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT

    # ====================== TESTS - CREATE PRODUCT ====================== #

    def test_create_new_product_successfully(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": response.json()["data"]["id"],
                "sellerId": self._user_profile_id(),
                "category": str(self._product_category()),
                "title": self._product_title(),
                "description": self._product_description(),
                "imageUris": self._product_image_uris(),
                "unitPrice": self._product_unit_price(),
                "stock": self._product_stock(),
                "status": str(ProductStatus.ACTIVE),
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["id"] is not None
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_create_new_product_with_integer_price_successfully(
        self, api_client: TestClient
    ) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": 499,
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": response.json()["data"]["id"],
                "sellerId": self._user_profile_id(),
                "category": str(self._product_category()),
                "title": self._product_title(),
                "description": self._product_description(),
                "imageUris": self._product_image_uris(),
                "unitPrice": 499.00,
                "stock": self._product_stock(),
                "status": str(ProductStatus.ACTIVE),
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["id"] is not None
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_create_new_product_with_invalid_unit_price(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": -10.5,
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> unitPrice: Input should be greater than or equal to 0.01",
            "instance": "/products",
        }

    def test_create_new_product_with_invalid_initial_stock(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": 0,
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> initialStock: Input should be greater than 0",
            "instance": "/products",
        }

    def test_create_new_product_with_empty_title(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": "",
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: String should have at least 3 characters",
            "instance": "/products",
        }

    def test_create_new_product_with_missing_required_fields(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        del create_product_request["title"]
        del create_product_request["initialStock"]

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: Field required; body -> initialStock: Field required",
            "instance": "/products",
        }

    def test_create_new_product_exceeds_image_limit(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(6),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> images: List should have at most 5 items after validation, not 6",
            "instance": "/products",
        }

    def test_create_new_product_with_invalid_image_urls(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=[("images", ("doc.gif", b"fake-image-bytes", "image/gif"))],
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"
        assert "Unsupported image type" in response.json()["detail"]

    def test_create_new_product_with_exceeded_max_lengths(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": "A" * 121,
            "description": "D" * 1001,
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": (
                "body -> title: String should have at most 120 characters; "
                "body -> description: String should have at most 1000 characters"
            ),
            "instance": "/products",
        }

    def test_create_new_product_with_invalid_category(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": "InvalidCategory",
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/products",
        }

    # ====================== TESTS - UPDATE PRODUCT ====================== #

    def test_update_product_successfully(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]
        product_created_at = response.json()["data"]["createdAt"]
        product_updated_at = response.json()["data"]["updatedAt"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": product_id,
                "sellerId": self._user_profile_id(),
                "category": str(update_product_request["category"]),
                "title": update_product_request["title"],
                "description": update_product_request["description"],
                "imageUris": update_product_request["existingImageUris"],
                "unitPrice": update_product_request["unitPrice"],
                "stock": update_product_request["stock"],
                "status": str(update_product_request["status"]),
                "createdAt": product_created_at,
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["updatedAt"] != product_updated_at

    def test_update_nonexistent_product(self, api_client: TestClient) -> None:
        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            "/products/9999",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Product '9999' not found",
            "instance": "/products/9999",
        }

    def test_update_product_with_invalid_price(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": -10.5,
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> unitPrice: Input should be greater than or equal to 0.01",
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_invalid_stock(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": -5,
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> stock: Input should be greater than or equal to 0",
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_empty_title(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": "",
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: String should have at least 3 characters",
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_missing_fields(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }
        del update_product_request["title"]
        del update_product_request["stock"]

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: Field required; body -> stock: Field required",
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_invalid_image_urls(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": ["invalid-url", "http://example.com/image4.jpg"],
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> existingImageUris -> 0: Input should be a valid URL, relative URL without a base",  # noqa: E501
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_exceeded_max_lengths(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": "A" * 121,
            "description": "D" * 1001,
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": (
                "body -> title: String should have at most 120 characters; "
                "body -> description: String should have at most 1000 characters"
            ),
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_invalid_category(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": "InvalidCategory",
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_invalid_status(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": "InvalidStatus",
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_unauthorized_user(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._another_customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Not allowed to update product '{product_id}'",
            "instance": f"/products/{product_id}",
        }

    # ====================== TESTS - IMAGES & ORDERING ====================== #

    def test_update_product_with_image_order_combining_existing_and_new(
        self, api_client: TestClient
    ) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        product_id = create_response.json()["data"]["id"]
        existing_uris = create_response.json()["data"]["imageUris"]
        kept_existing = existing_uris[0]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": [kept_existing],
            "imageOrder": ["__new__:0", kept_existing],
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.ACTIVE,
        }
        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            files=self._image_files(1),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["imageUris"] == [
            "https://fake-bucket.s3.amazonaws.com/products/image1.jpg",
            kept_existing,
        ]

    def test_update_product_with_invalid_image_order_token(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        product_id = create_response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "existingImageUris": create_response.json()["data"]["imageUris"],
            "imageOrder": ["__new__:nope"],
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.ACTIVE,
        }
        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            files=self._image_files(1),
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "Invalid imageOrder token" in response.json()["detail"]

    def test_update_product_with_no_images_at_all_returns_400(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        product_id = create_response.json()["data"]["id"]

        update_product_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.ACTIVE,
        }
        response = api_client.put(
            f"/products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "image" in response.json()["detail"].lower()

    # ====================== TESTS - GET PRODUCT OF USER ====================== #

    def test_get_products_of_user_successfully(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = create_response.json()["data"]["id"]
        product_created_at = create_response.json()["data"]["createdAt"]
        product_updated_at = create_response.json()["data"]["updatedAt"]

        response = api_client.get("/products/me", headers=self._customer_headers())

        assert response.url == f"{APPLICATION_URL}/products/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                {
                    "id": product_id,
                    "sellerId": self._user_profile_id(),
                    "category": str(self._product_category()),
                    "title": self._product_title(),
                    "description": self._product_description(),
                    "imageUris": self._product_image_uris(),
                    "unitPrice": self._product_unit_price(),
                    "stock": self._product_stock(),
                    "status": str(ProductStatus.ACTIVE),
                    "createdAt": product_created_at,
                    "updatedAt": product_updated_at,
                }
            ]
        }

    # ====================== TESTS - GET PRODUCT BY ID ====================== #

    def test_get_product_by_id_successfully(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = create_response.json()["data"]["id"]
        product_created_at = create_response.json()["data"]["createdAt"]
        product_updated_at = create_response.json()["data"]["updatedAt"]

        response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": product_id,
                "sellerId": self._user_profile_id(),
                "category": str(self._product_category()),
                "title": self._product_title(),
                "description": self._product_description(),
                "imageUris": self._product_image_uris(),
                "unitPrice": self._product_unit_price(),
                "stock": self._product_stock(),
                "status": str(ProductStatus.ACTIVE),
                "createdAt": product_created_at,
                "updatedAt": product_updated_at,
            }
        }

    def test_get_nonexistent_product(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/products/9999",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Product '9999' not found",
            "instance": "/products/9999",
        }

    def test_get_product_with_invalid_id(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/products/not-an-int",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/not-an-int"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": (
                "path -> product_id: Input should be a valid integer, "
                "unable to parse string as an integer"
            ),
            "instance": "/products/not-an-int",
        }

    # ====================== TESTS - GET PRODUCTS BY IDS ====================== #

    def test_get_products_by_ids_successfully(self, api_client: TestClient) -> None:
        first_create_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        second_create_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "unitPrice": self._another_product_unit_price(),
            "initialStock": self._another_product_stock(),
        }

        first_response = api_client.post(
            "/products",
            data=first_create_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        second_response = api_client.post(
            "/products",
            data=second_create_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        first_product_id = first_response.json()["data"]["id"]
        second_product_id = second_response.json()["data"]["id"]

        response = api_client.get(
            "/products",
            params=[("ids", first_product_id), ("ids", second_product_id)],
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        returned_ids = sorted(item["id"] for item in response.json()["data"])
        assert returned_ids == sorted([first_product_id, second_product_id])
        assert len(response.json()["data"]) == 2

    def test_get_products_by_ids_with_single_id(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = create_response.json()["data"]["id"]
        product_created_at = create_response.json()["data"]["createdAt"]
        product_updated_at = create_response.json()["data"]["updatedAt"]

        response = api_client.get(
            "/products",
            params={"ids": product_id},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                {
                    "id": product_id,
                    "sellerId": self._user_profile_id(),
                    "category": str(self._product_category()),
                    "title": self._product_title(),
                    "description": self._product_description(),
                    "imageUris": self._product_image_uris(),
                    "unitPrice": self._product_unit_price(),
                    "stock": self._product_stock(),
                    "status": str(ProductStatus.ACTIVE),
                    "createdAt": product_created_at,
                    "updatedAt": product_updated_at,
                }
            ]
        }

    def test_get_products_by_ids_with_partial_match(self, api_client: TestClient) -> None:
        create_product_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        create_response = api_client.post(
            "/products",
            data=create_product_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        product_id = create_response.json()["data"]["id"]

        response = api_client.get(
            "/products",
            params=[("ids", product_id), ("ids", 9999)],
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        returned_ids = [item["id"] for item in response.json()["data"]]
        assert returned_ids == [product_id]

    def test_get_products_by_ids_without_ids_param(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/products",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {"data": []}

    def test_get_products_by_ids_includes_non_active_products(
        self,
        api_client: TestClient,
    ) -> None:
        active_request: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        paused_request: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "unitPrice": self._another_product_unit_price(),
            "initialStock": self._another_product_stock(),
        }

        active_response = api_client.post(
            "/products",
            data=active_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        paused_response = api_client.post(
            "/products",
            data=paused_request,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )

        active_id = active_response.json()["data"]["id"]
        paused_id = paused_response.json()["data"]["id"]

        update_paused_response = api_client.put(
            f"/products/{paused_id}",
            data={
                "category": paused_request["category"],
                "title": paused_request["title"],
                "description": paused_request["description"],
                "existingImageUris": paused_response.json()["data"]["imageUris"],
                "unitPrice": paused_request["unitPrice"],
                "stock": paused_request["initialStock"],
                "status": ProductStatus.PAUSED,
            },
            headers=self._customer_headers(),
        )
        assert update_paused_response.status_code == status.HTTP_200_OK

        response = api_client.get(
            "/products",
            params=[("ids", active_id), ("ids", paused_id)],
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        returned_ids = sorted(item["id"] for item in response.json()["data"])
        assert returned_ids == sorted([active_id, paused_id])

    def test_get_products_by_ids_with_invalid_id(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/products",
            params={"ids": "not-an-int"},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": (
                "query -> ids -> 0: Input should be a valid integer, "
                "unable to parse string as an integer"
            ),
            "instance": "/products",
        }

    # ====================== TESTS - BLOCKED STATUS IN RESPONSE ====================== #

    def test_get_product_by_id_shows_blocked_status_when_admin_blocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_product(api_client, product_id)

        response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["status"] == str(ProductAdminStatus.BLOCKED)

    def test_get_product_by_id_shows_original_status_when_admin_unblocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_product(api_client, product_id)
        self._unblock_product(api_client, product_id)

        response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["status"] == str(ProductStatus.ACTIVE)

    def test_get_products_of_user_shows_blocked_status_when_admin_blocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_product(api_client, product_id)

        response = api_client.get("/products/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        products = response.json()["data"]
        blocked = next(p for p in products if p["id"] == product_id)
        assert blocked["status"] == str(ProductAdminStatus.BLOCKED)

    def test_get_products_by_ids_shows_blocked_status_when_admin_blocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_product(api_client, product_id)

        response = api_client.get(
            "/products",
            params={"ids": product_id},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["data"]) == 1
        assert response.json()["data"][0]["status"] == str(ProductAdminStatus.BLOCKED)

    def test_get_products_by_ids_blocked_and_allowed_products_show_correct_statuses(
        self, api_client: TestClient
    ) -> None:
        blocked_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        allowed_data: dict[str, Any] = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "unitPrice": self._another_product_unit_price(),
            "initialStock": self._another_product_stock(),
        }
        blocked_create = api_client.post(
            "/products",
            data=blocked_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        allowed_create = api_client.post(
            "/products",
            data=allowed_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert blocked_create.status_code == status.HTTP_201_CREATED
        assert allowed_create.status_code == status.HTTP_201_CREATED

        blocked_id = blocked_create.json()["data"]["id"]
        allowed_id = allowed_create.json()["data"]["id"]

        self._block_product(api_client, blocked_id)

        response = api_client.get(
            "/products",
            params=[("ids", blocked_id), ("ids", allowed_id)],
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        by_id = {p["id"]: p for p in response.json()["data"]}
        assert by_id[blocked_id]["status"] == str(ProductAdminStatus.BLOCKED)
        assert by_id[allowed_id]["status"] == str(ProductStatus.ACTIVE)

    def test_get_product_by_id_shows_blocked_status_when_seller_blocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_seller(api_client)

        response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["status"] == str(ProductAdminStatus.BLOCKED)

    def test_get_product_by_id_shows_original_status_when_seller_activated(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_seller(api_client)
        self._activate_seller(api_client)

        response = api_client.get(
            f"/products/{product_id}",
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["status"] == str(ProductStatus.ACTIVE)

    def test_get_products_of_user_shows_blocked_status_when_seller_blocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_seller(api_client)

        response = api_client.get("/products/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        products = response.json()["data"]
        blocked = next(p for p in products if p["id"] == product_id)
        assert blocked["status"] == str(ProductAdminStatus.BLOCKED)

    def test_get_products_by_ids_shows_blocked_status_when_seller_blocked(
        self, api_client: TestClient
    ) -> None:
        create_data: dict[str, Any] = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }
        create_response = api_client.post(
            "/products",
            data=create_data,
            files=self._image_files(2),
            headers=self._customer_headers(),
        )
        assert create_response.status_code == status.HTTP_201_CREATED
        product_id = create_response.json()["data"]["id"]

        self._block_seller(api_client)

        response = api_client.get(
            "/products",
            params={"ids": product_id},
            headers=self._customer_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["data"]) == 1
        assert response.json()["data"][0]["status"] == str(ProductAdminStatus.BLOCKED)

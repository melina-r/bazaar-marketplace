from typing import Any

from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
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

    def _admin_profile_id(self) -> str:
        return "3"

    def _admin_headers(self) -> dict:
        return {
            "X-User-ID": "admin_user_id",
            "X-User-Profile-ID": self._admin_profile_id(),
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

    # ====================== TESTS - UPDATE PRODUCT ====================== #

    def test_admin_update_product_successfully(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]
        product_created_at = response.json()["data"]["createdAt"]
        product_updated_at = response.json()["data"]["updatedAt"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": product_id,
                "sellerId": self._user_profile_id(),
                "category": str(admin_update_product_request["category"]),
                "title": admin_update_product_request["title"],
                "description": admin_update_product_request["description"],
                "imageUris": admin_update_product_request["imageUris"],
                "unitPrice": admin_update_product_request["unitPrice"],
                "stock": admin_update_product_request["stock"],
                "status": str(admin_update_product_request["status"]),
                "adminStatus": str(admin_update_product_request["adminStatus"]),
                "createdAt": product_created_at,
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["updatedAt"] != product_updated_at

    def test_admin_update_nonexistent_product(self, api_client: TestClient) -> None:
        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            "/admin/products/9999",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Product '9999' not found",
            "instance": "/admin/products/9999",
        }

    def test_admin_update_product_with_invalid_price(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": -10.00,  # Invalid price
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> unitPrice: Input should be greater than or equal to 0.01",
            "instance": f"/admin/products/{product_id}",
        }

    def test_admin_update_product_with_invalid_stock(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": -5,  # Invalid stock
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> stock: Input should be greater than or equal to 0",
            "instance": f"/admin/products/{product_id}",
        }

    def test_admin_update_product_with_empty_title(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": "",  # Empty title
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: String should have at least 3 characters",
            "instance": f"/admin/products/{product_id}",
        }

    def test_admin_update_product_with_missing_fields(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            # Missing required fields like 'title' and 'unitPrice'
            "category": self._another_product_category(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: Field required; body -> unitPrice: Field required",
            "instance": f"/admin/products/{product_id}",
        }

    def test_admin_update_product_with_invalid_image_urls(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": ["invalid-url"],  # Invalid image URL
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> imageUris -> 0: Input should be a valid URL, relative URL without a base",  # noqa: E501
            "instance": f"/admin/products/{product_id}",
        }

    def test_admin_update_product_with_exceeded_max_lengths(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": "A" * 121,  # Exceeds max length of 120
            "description": "B" * 1001,  # Exceeds max length of 1000
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> title: String should have at most 120 characters; body -> description: String should have at most 1000 characters",  # noqa: E501
            "instance": f"/admin/products/{product_id}",
        }

    def test_admin_update_product_with_invalid_category(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": "InvalidCategory",  # Invalid category
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/admin/products/1",
        }

    def test_admin_update_product_with_invalid_status(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": "InvalidStatus",  # Invalid status
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> status: Input should be 'active' or 'paused'",
            "instance": "/admin/products/1",
        }

    def test_admin_update_product_with_invalid_admin_status(self, api_client: TestClient) -> None:
        response = self._post_new_product(api_client)

        product_id = response.json()["data"]["id"]

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": "InvalidAdminStatus",  # Invalid admin status
        }

        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> adminStatus: Input should be 'allowed' or 'blocked'",
            "instance": "/admin/products/1",
        }

    def test_admin_update_product_with_unauthorized_user(self, api_client: TestClient) -> None:
        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.ALLOWED,
        }

        response = api_client.put(
            "/admin/products/1",
            json=admin_update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/1"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": "/admin/products/1",
        }

    # ====================== TESTS - GET PRODUCT BY ID ====================== #

    def test_admin_get_product_by_id_successfully(self, api_client: TestClient) -> None:
        create_response = self._post_new_product(api_client)

        product_id = create_response.json()["data"]["id"]
        product_created_at = create_response.json()["data"]["createdAt"]
        product_updated_at = create_response.json()["data"]["updatedAt"]

        response = api_client.get(
            f"/admin/products/{product_id}",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}"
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
                "adminStatus": str(ProductAdminStatus.ALLOWED),
                "createdAt": product_created_at,
                "updatedAt": product_updated_at,
            }
        }

    def test_admin_get_product_by_id_shows_blocked_admin_status_when_seller_blocked(
        self, api_client: TestClient
    ) -> None:
        create_response = self._post_new_product(api_client)
        product_id = create_response.json()["data"]["id"]

        block_response = api_client.post(
            f"/internal/user-profiles/{self._user_profile_id()}/block",
            headers=self._admin_headers(),
        )
        assert block_response.status_code == status.HTTP_204_NO_CONTENT

        response = api_client.get(
            f"/admin/products/{product_id}",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["adminStatus"] == str(ProductAdminStatus.BLOCKED)

    def test_admin_get_nonexistent_product(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/admin/products/9999",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Product '9999' not found",
            "instance": "/admin/products/9999",
        }

    def test_admin_get_product_with_invalid_id(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/admin/products/not-an-int",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/not-an-int"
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
            "instance": "/admin/products/not-an-int",
        }

    def test_admin_get_product_with_unauthorized_user(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/admin/products/1",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/1"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": "/admin/products/1",
        }

    # ====================== TESTS - GET PRODUCTS ====================== #

    def test_admin_get_all_products_with_no_products(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/admin/products",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products"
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

    def test_admin_get_all_products_with_multiple_products(self, api_client: TestClient) -> None:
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

        self._post_new_product(api_client, create_product_request_1)
        self._post_new_product(api_client, create_product_request_2)

        response = api_client.get(
            "/admin/products",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        response_data = response.json()
        assert len(response_data["data"]) == 2

        product_data_1 = response_data["data"][1]
        assert product_data_1["title"] == create_product_request_1["title"]
        assert product_data_1["description"] == create_product_request_1["description"]
        assert product_data_1["unitPrice"] == create_product_request_1["unitPrice"]
        assert product_data_1["stock"] == create_product_request_1["initialStock"]
        assert product_data_1["status"] == str(ProductStatus.ACTIVE)
        assert product_data_1["adminStatus"] == str(ProductAdminStatus.ALLOWED)

        product_data_2 = response_data["data"][0]
        assert product_data_2["title"] == create_product_request_2["title"]
        assert product_data_2["description"] == create_product_request_2["description"]
        assert product_data_2["unitPrice"] == create_product_request_2["unitPrice"]
        assert product_data_2["stock"] == create_product_request_2["initialStock"]
        assert product_data_2["status"] == str(ProductStatus.ACTIVE)
        assert product_data_2["adminStatus"] == str(ProductAdminStatus.ALLOWED)

        assert response.json()["pagination"] == {
            "page": 1,
            "pageSize": 20,
            "total": 2,
            "totalPages": 1,
            "hasMore": False,
        }

    def test_admin_get_all_products_with_pagination(self, api_client: TestClient) -> None:
        for i in range(5):
            self._post_new_product(api_client, {"title": f"Product {i}"})

        response = api_client.get(
            "/admin/products?page=1&pageSize=2",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products?page=1&pageSize=2"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        response_data = response.json()
        assert len(response_data["data"]) == 2
        assert response_data["data"][0]["title"] == "Product 4"
        assert response_data["data"][1]["title"] == "Product 3"

    def test_admin_get_all_products_with_query_matching_title(self, api_client: TestClient) -> None:
        self._post_new_product(api_client, {"title": "Smartphone Pro"})
        self._post_new_product(api_client, {"title": "T-Shirt"})

        response = api_client.get(
            "/admin/products?query=smart",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        response_data = response.json()
        assert len(response_data["data"]) == 1
        assert response_data["data"][0]["title"] == "Smartphone Pro"
        assert response_data["pagination"]["total"] == 1

    def test_admin_get_all_products_with_query_matching_no_products(
        self, api_client: TestClient
    ) -> None:
        self._post_new_product(api_client, {"title": "Smartphone Pro"})

        response = api_client.get(
            "/admin/products?query=nonexistent",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        response_data = response.json()
        assert response_data["data"] == []
        assert response_data["pagination"]["total"] == 0

    def test_admin_get_all_products_with_query_and_pagination(self, api_client: TestClient) -> None:
        for i in range(3):
            self._post_new_product(api_client, {"title": f"Smartphone {i}"})
        self._post_new_product(api_client, {"title": "T-Shirt"})

        response = api_client.get(
            "/admin/products?query=smartphone&page=1&pageSize=2",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_200_OK
        response_data = response.json()
        assert len(response_data["data"]) == 2
        assert response_data["data"][0]["title"] == "Smartphone 2"
        assert response_data["data"][1]["title"] == "Smartphone 1"
        assert response_data["pagination"] == {
            "page": 1,
            "pageSize": 2,
            "total": 3,
            "totalPages": 2,
            "hasMore": True,
        }

    def test_admin_get_all_products_with_unauthorized_user(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/admin/products",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": "/admin/products",
        }

    # ====================== TESTS - GET PRODUCT STATUS HISTORY ====================== #

    def test_admin_get_product_status_history_with_no_changes(self, api_client: TestClient) -> None:
        create_response = self._post_new_product(api_client)

        product_id = create_response.json()["data"]["id"]

        response = api_client.get(
            f"/admin/products/{product_id}/status-history",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}/status-history"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {"data": []}

    def test_admin_get_product_status_history_with_multiple_changes(
        self, api_client: TestClient
    ) -> None:
        create_response = self._post_new_product(api_client)

        product_id = create_response.json()["data"]["id"]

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
            f"products/{product_id}",
            data=update_product_request,
            headers=self._customer_headers(),
        )
        assert response.status_code == status.HTTP_200_OK

        admin_update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
            "adminStatus": ProductAdminStatus.BLOCKED,
        }
        response = api_client.put(
            f"/admin/products/{product_id}",
            json=admin_update_product_request,
            headers=self._admin_headers(),
        )
        assert response.status_code == status.HTTP_200_OK

        response = api_client.get(
            f"/admin/products/{product_id}/status-history",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}/status-history"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert len(response.json()["data"]) == 2

        assert response.json() == {
            "data": [
                {
                    "changedBy": self._admin_profile_id(),
                    "fieldName": "admin_status",
                    "oldStatus": str(ProductAdminStatus.ALLOWED),
                    "newStatus": str(ProductAdminStatus.BLOCKED),
                    "changedAt": response.json()["data"][0]["changedAt"],
                },
                {
                    "changedBy": self._user_profile_id(),
                    "fieldName": "status",
                    "oldStatus": str(ProductStatus.ACTIVE),
                    "newStatus": str(ProductStatus.PAUSED),
                    "changedAt": response.json()["data"][1]["changedAt"],
                },
            ]
        }

    def test_admin_get_product_status_history_forbidden_for_customer(
        self, api_client: TestClient
    ) -> None:
        create_response = self._post_new_product(api_client)

        product_id = create_response.json()["data"]["id"]

        response = api_client.get(
            f"/admin/products/{product_id}/status-history",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/{product_id}/status-history"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": f"/admin/products/{product_id}/status-history",
        }

    def test_admin_get_product_status_history_nonexistent_product(
        self, api_client: TestClient
    ) -> None:
        response = api_client.get(
            "/admin/products/9999/status-history",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/products/9999/status-history"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Product '9999' not found",
            "instance": "/admin/products/9999/status-history",
        }

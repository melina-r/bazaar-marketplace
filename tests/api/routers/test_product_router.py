from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL


class TestUserProfileRouter:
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
        return ["http://example.com/image1.jpg", "http://example.com/image2.jpg"]

    def _another_product_image_uris(self) -> list[str]:
        return ["http://example.com/image3.jpg", "http://example.com/image4.jpg"]

    def _product_unit_price(self) -> float:
        return 499.99

    def _another_product_unit_price(self) -> float:
        return 19.99

    def _product_stock(self) -> int:
        return 100

    def _another_product_stock(self) -> int:
        return 200

    # ====================== TESTS - CREATE USER PROFILE ====================== #

    def test_create_new_product_successfully(self, api_client: TestClient) -> None:
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": 499,
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": -10.5,
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": 0,
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": "",
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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
        create_product_request = {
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
            json=create_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": [
                "http://example.com/image1.jpg",
                "http://example.com/image2.jpg",
                "http://example.com/image3.jpg",
                "http://example.com/image4.jpg",
                "http://example.com/image5.jpg",
                "http://example.com/image6.jpg",
            ],
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> imageUris: List should have at most 5 items after validation, not 6",
            "instance": "/products",
        }

    def test_create_new_product_with_invalid_image_urls(self, api_client: TestClient) -> None:
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": ["invalid-url", "http://example.com/image2.jpg"],
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> imageUris -> 0: Input should be a valid URL, relative URL without a base",  # noqa: E501
            "instance": "/products",
        }

    def test_create_new_product_with_exceeded_max_lengths(self, api_client: TestClient) -> None:
        create_product_request = {
            "category": self._product_category(),
            "title": "A" * 121,
            "description": "D" * 1001,
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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
        create_product_request = {
            "category": "InvalidCategory",
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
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

    # ====================== TESTS - UPDATE USER PROFILE ====================== #

    def test_update_product_successfully(self, api_client: TestClient) -> None:
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]
        product_created_at = response.json()["data"]["createdAt"]
        product_updated_at = response.json()["data"]["updatedAt"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
                "imageUris": update_product_request["imageUris"],
                "unitPrice": update_product_request["unitPrice"],
                "stock": update_product_request["stock"],
                "status": str(update_product_request["status"]),
                "createdAt": product_created_at,
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["updatedAt"] != product_updated_at

    def test_update_nonexistent_product(self, api_client: TestClient) -> None:
        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            "/products/9999",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": -10.5,
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": -5,
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": "",
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }
        del update_product_request["title"]
        del update_product_request["stock"]

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": ["invalid-url", "http://example.com/image4.jpg"],
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/products/{product_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "body -> imageUris -> 0: Input should be a valid URL, relative URL without a base",  # noqa: E501
            "instance": f"/products/{product_id}",
        }

    def test_update_product_with_exceeded_max_lengths(self, api_client: TestClient) -> None:
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": "A" * 121,
            "description": "D" * 1001,
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": "InvalidCategory",
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": "InvalidStatus",
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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
        create_product_request = {
            "category": self._product_category(),
            "title": self._product_title(),
            "description": self._product_description(),
            "imageUris": self._product_image_uris(),
            "unitPrice": self._product_unit_price(),
            "initialStock": self._product_stock(),
        }

        response = api_client.post(
            "/products",
            json=create_product_request,
            headers=self._customer_headers(),
        )

        product_id = response.json()["data"]["id"]

        update_product_request = {
            "category": self._another_product_category(),
            "title": self._another_product_title(),
            "description": self._another_product_description(),
            "imageUris": self._another_product_image_uris(),
            "unitPrice": self._another_product_unit_price(),
            "stock": self._another_product_stock(),
            "status": ProductStatus.PAUSED,
        }

        response = api_client.put(
            f"/products/{product_id}",
            json=update_product_request,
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

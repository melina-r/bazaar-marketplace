from typing import Any, cast

from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.user_role import UserRole


class TestSellerListingsRouter:
    # ====================== HELPERS ====================== #

    def _seller_headers(self, profile_id: str) -> dict:
        return {
            "X-User-ID": f"user-{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": UserRole.CUSTOMER,
        }

    def _create_product(
        self,
        api_client: TestClient,
        seller_id: str = "1",
        category: ProductCategory = ProductCategory.ELECTRONICS,
        title: str = "Smartphone",
        description: str = "A brand new smartphone with amazing features.",
        unit_price: float = 499.99,
        initial_stock: int = 100,
    ) -> dict:
        create_data: dict[str, Any] = {
            "category": category,
            "title": title,
            "description": description,
            "unitPrice": unit_price,
            "initialStock": initial_stock,
        }
        response = api_client.post(
            "/products",
            data=create_data,
            files=[("images", ("image1.jpg", b"fake-image-bytes", "image/jpeg"))],
            headers=self._seller_headers(seller_id),
        )
        assert response.status_code == status.HTTP_201_CREATED
        return cast(dict, response.json()["data"])

    def _update_product(
        self,
        api_client: TestClient,
        product: dict,
        seller_id: str,
        stock: int | None = None,
        product_status: ProductStatus | None = None,
    ) -> None:
        update_data: dict[str, Any] = {
            "category": product["category"],
            "title": product["title"],
            "description": product["description"],
            "existingImageUris": product["imageUris"],
            "unitPrice": product["unitPrice"],
            "stock": stock if stock is not None else product["stock"],
            "status": (product_status if product_status is not None else product["status"]),
        }
        response = api_client.put(
            f"/products/{product['id']}",
            data=update_data,
            headers=self._seller_headers(seller_id),
        )
        assert response.status_code == status.HTTP_200_OK

    # ====================== TESTS - LISTING ====================== #

    def test_returns_empty_when_seller_has_no_products(self, api_client: TestClient) -> None:
        response = api_client.get("/products/seller/999")

        assert response.status_code == status.HTTP_200_OK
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

    def test_returns_only_products_of_the_requested_seller(self, api_client: TestClient) -> None:
        mine = self._create_product(api_client, seller_id="1", title="Mine")
        self._create_product(api_client, seller_id="2", title="Theirs")

        response = api_client.get("/products/seller/1")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [mine["id"]]
        assert response.json()["pagination"]["total"] == 1

    def test_returns_catalog_item_shape(self, api_client: TestClient) -> None:
        product = self._create_product(api_client, seller_id="1")

        response = api_client.get("/products/seller/1")

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == [
            {
                "id": product["id"],
                "category": product["category"],
                "title": product["title"],
                "unitPrice": product["unitPrice"],
                "imageUri": product["imageUris"][0],
                "createdAt": product["createdAt"],
            }
        ]

    def test_orders_by_created_at_desc(self, api_client: TestClient) -> None:
        first = self._create_product(api_client, seller_id="1", title="First")
        second = self._create_product(api_client, seller_id="1", title="Second")
        third = self._create_product(api_client, seller_id="1", title="Third")

        response = api_client.get("/products/seller/1")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [third["id"], second["id"], first["id"]]

    # ====================== TESTS - EXCLUDES INACTIVE / NO STOCK ====================== #

    def test_excludes_paused_products(self, api_client: TestClient) -> None:
        active = self._create_product(api_client, seller_id="1", title="Active")
        paused = self._create_product(api_client, seller_id="1", title="Paused")
        self._update_product(api_client, paused, seller_id="1", product_status=ProductStatus.PAUSED)

        response = api_client.get("/products/seller/1")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [active["id"]]

    def test_excludes_products_without_stock(self, api_client: TestClient) -> None:
        active = self._create_product(api_client, seller_id="1", title="In stock")
        out_of_stock = self._create_product(api_client, seller_id="1", title="Out of stock")
        self._update_product(api_client, out_of_stock, seller_id="1", stock=0)

        response = api_client.get("/products/seller/1")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [active["id"]]

    # ====================== TESTS - PAGINATION ====================== #

    def test_paginates_results(self, api_client: TestClient) -> None:
        created = [
            self._create_product(api_client, seller_id="1", title=f"Product {i}") for i in range(5)
        ]

        response = api_client.get("/products/seller/1", params={"page": 1, "pageSize": 2})

        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["data"]) == 2
        assert response.json()["pagination"] == {
            "page": 1,
            "pageSize": 2,
            "total": 5,
            "totalPages": 3,
            "hasMore": True,
        }
        first_page_ids = [item["id"] for item in response.json()["data"]]
        assert first_page_ids == [created[4]["id"], created[3]["id"]]

        response = api_client.get("/products/seller/1", params={"page": 3, "pageSize": 2})
        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["data"]) == 1
        assert response.json()["pagination"]["hasMore"] is False

    def test_with_invalid_page_returns_bad_request(self, api_client: TestClient) -> None:
        response = api_client.get("/products/seller/1", params={"page": 0})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_with_page_size_above_limit_returns_bad_request(self, api_client: TestClient) -> None:
        response = api_client.get("/products/seller/1", params={"pageSize": 51})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

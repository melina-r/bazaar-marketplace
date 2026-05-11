from typing import Any, cast

from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.product_admin_status import ProductAdminStatus
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL


class TestCatalogRouter:
    # ====================== ACCESSING ====================== #

    def _customer_headers(self) -> dict:
        return {
            "X-User-ID": "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3",
            "X-User-Profile-ID": "1",
            "X-User-Role": UserRole.CUSTOMER,
        }

    def _create_product(
        self,
        api_client: TestClient,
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
            headers=self._customer_headers(),
        )
        assert response.status_code == status.HTTP_201_CREATED
        return cast(dict, response.json()["data"])

    def _admin_headers(self) -> dict:
        return {
            "X-User-ID": "admin_user_id",
            "X-User-Profile-ID": "2",
            "X-User-Role": UserRole.ADMIN,
        }

    def _block_product(self, api_client: TestClient, product: dict) -> None:
        response = api_client.put(
            f"/admin/products/{product['id']}",
            json={
                "category": product["category"],
                "title": product["title"],
                "description": product["description"],
                "imageUris": product["imageUris"],
                "unitPrice": product["unitPrice"],
                "stock": product["stock"],
                "status": product["status"],
                "adminStatus": ProductAdminStatus.BLOCKED,
            },
            headers=self._admin_headers(),
        )
        assert response.status_code == status.HTTP_200_OK

    def _update_product(
        self,
        api_client: TestClient,
        product: dict,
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
            headers=self._customer_headers(),
        )
        assert response.status_code == status.HTTP_200_OK

    # ====================== TESTS - DEFAULT LISTING ====================== #

    def test_get_catalog_returns_empty_when_no_products(self, api_client: TestClient) -> None:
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

    def test_get_catalog_returns_active_products_with_stock(
        self,
        api_client: TestClient,
    ) -> None:
        product = self._create_product(api_client)

        response = api_client.get("/catalog")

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
        assert response.json()["pagination"]["total"] == 1

    def test_get_catalog_orders_by_created_at_desc(self, api_client: TestClient) -> None:
        first = self._create_product(api_client, title="First product")
        second = self._create_product(api_client, title="Second product")
        third = self._create_product(api_client, title="Third product")

        response = api_client.get("/catalog")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [third["id"], second["id"], first["id"]]

    # ====================== TESTS - EXCLUDES INACTIVE / NO STOCK ====================== #

    def test_get_catalog_excludes_paused_products(self, api_client: TestClient) -> None:
        active = self._create_product(api_client, title="Active product")
        paused = self._create_product(api_client, title="Paused product")
        self._update_product(api_client, paused, product_status=ProductStatus.PAUSED)

        response = api_client.get("/catalog")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [active["id"]]

    def test_get_catalog_excludes_products_without_stock(
        self,
        api_client: TestClient,
    ) -> None:
        active = self._create_product(api_client, title="In stock")
        out_of_stock = self._create_product(api_client, title="Out of stock")
        self._update_product(api_client, out_of_stock, stock=0)

        response = api_client.get("/catalog")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [active["id"]]

    # ====================== TESTS - CATEGORY FILTER ====================== #

    def test_get_catalog_filters_by_single_category(self, api_client: TestClient) -> None:
        electronics = self._create_product(
            api_client,
            category=ProductCategory.ELECTRONICS,
            title="Phone",
        )
        self._create_product(
            api_client,
            category=ProductCategory.FASHION,
            title="Shirt",
        )

        response = api_client.get("/catalog", params={"categories": "electronics"})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [electronics["id"]]

    def test_get_catalog_filters_by_multiple_categories(self, api_client: TestClient) -> None:
        electronics = self._create_product(
            api_client,
            category=ProductCategory.ELECTRONICS,
            title="Phone",
        )
        fashion = self._create_product(
            api_client,
            category=ProductCategory.FASHION,
            title="Shirt",
        )
        self._create_product(
            api_client,
            category=ProductCategory.BOOKS,
            title="Novel",
        )

        response = api_client.get(
            "/catalog",
            params=[("categories", "electronics"), ("categories", "fashion")],
        )

        assert response.status_code == status.HTTP_200_OK
        ids = sorted(item["id"] for item in response.json()["data"])
        assert ids == sorted([electronics["id"], fashion["id"]])

    def test_get_catalog_with_invalid_category_returns_bad_request(
        self,
        api_client: TestClient,
    ) -> None:
        response = api_client.get("/catalog", params={"categories": "not-a-category"})

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    # ====================== TESTS - PRICE FILTER ====================== #

    def test_get_catalog_filters_by_min_price(self, api_client: TestClient) -> None:
        cheap = self._create_product(api_client, title="Cheap", unit_price=10.0)
        expensive = self._create_product(api_client, title="Expensive", unit_price=500.0)

        response = api_client.get("/catalog", params={"minPrice": 100})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [expensive["id"]]
        assert cheap["id"] not in ids

    def test_get_catalog_filters_by_max_price(self, api_client: TestClient) -> None:
        cheap = self._create_product(api_client, title="Cheap", unit_price=10.0)
        expensive = self._create_product(api_client, title="Expensive", unit_price=500.0)

        response = api_client.get("/catalog", params={"maxPrice": 100})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [cheap["id"]]
        assert expensive["id"] not in ids

    def test_get_catalog_filters_by_price_range(self, api_client: TestClient) -> None:
        self._create_product(api_client, title="Cheap", unit_price=10.0)
        mid = self._create_product(api_client, title="Mid", unit_price=100.0)
        self._create_product(api_client, title="Expensive", unit_price=500.0)

        response = api_client.get("/catalog", params={"minPrice": 50, "maxPrice": 200})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [mid["id"]]

    # ====================== TESTS - SEARCH ====================== #

    def test_get_catalog_searches_by_title(self, api_client: TestClient) -> None:
        match = self._create_product(api_client, title="Wireless headphones")
        self._create_product(api_client, title="Cotton t-shirt")

        response = api_client.get("/catalog", params={"searchTerm": "headphones"})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [match["id"]]

    def test_get_catalog_searches_by_description(self, api_client: TestClient) -> None:
        match = self._create_product(
            api_client,
            title="Generic title A",
            description="Includes a unique keyword: quantumfoo",
        )
        self._create_product(
            api_client,
            title="Generic title B",
            description="Just a regular description.",
        )

        response = api_client.get("/catalog", params={"searchTerm": "quantumfoo"})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [match["id"]]

    def test_get_catalog_search_is_case_insensitive(self, api_client: TestClient) -> None:
        match = self._create_product(api_client, title="Wireless Headphones")

        response = api_client.get("/catalog", params={"searchTerm": "HEADPHONES"})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [match["id"]]

    def test_get_catalog_search_with_no_matches_returns_empty(
        self,
        api_client: TestClient,
    ) -> None:
        self._create_product(api_client, title="Smartphone")

        response = api_client.get("/catalog", params={"searchTerm": "completelyunrelated"})

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []
        assert response.json()["pagination"]["total"] == 0

    # ====================== TESTS - COMBINED FILTERS ====================== #

    def test_get_catalog_combines_category_and_price_filters(
        self,
        api_client: TestClient,
    ) -> None:
        match = self._create_product(
            api_client,
            category=ProductCategory.ELECTRONICS,
            title="Phone",
            unit_price=300.0,
        )
        self._create_product(
            api_client,
            category=ProductCategory.ELECTRONICS,
            title="Cheap charger",
            unit_price=10.0,
        )
        self._create_product(
            api_client,
            category=ProductCategory.FASHION,
            title="Expensive coat",
            unit_price=300.0,
        )

        response = api_client.get(
            "/catalog",
            params={"categories": "electronics", "minPrice": 100, "maxPrice": 500},
        )

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [match["id"]]

    def test_get_catalog_combines_search_and_category(
        self,
        api_client: TestClient,
    ) -> None:
        match = self._create_product(
            api_client,
            category=ProductCategory.ELECTRONICS,
            title="Wireless headphones",
        )
        self._create_product(
            api_client,
            category=ProductCategory.FASHION,
            title="Wireless headphones costume",
            description="Costume of headphones",
        )

        response = api_client.get(
            "/catalog",
            params={"searchTerm": "headphones", "categories": "electronics"},
        )

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [match["id"]]

    # ====================== TESTS - PAGINATION ====================== #

    def test_get_catalog_paginates_results(self, api_client: TestClient) -> None:
        created = [self._create_product(api_client, title=f"Product {i}") for i in range(5)]

        response = api_client.get("/catalog", params={"page": 1, "pageSize": 2})

        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["data"]) == 2
        assert response.json()["pagination"] == {
            "page": 1,
            "pageSize": 2,
            "total": 5,
            "totalPages": 3,
            "hasMore": True,
        }
        # Most recent first
        first_page_ids = [item["id"] for item in response.json()["data"]]
        assert first_page_ids == [created[4]["id"], created[3]["id"]]

        response = api_client.get("/catalog", params={"page": 3, "pageSize": 2})
        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["data"]) == 1
        assert response.json()["pagination"]["hasMore"] is False

    def test_get_catalog_with_invalid_page_returns_bad_request(
        self,
        api_client: TestClient,
    ) -> None:
        response = api_client.get("/catalog", params={"page": 0})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_get_catalog_with_page_size_above_limit_returns_bad_request(
        self,
        api_client: TestClient,
    ) -> None:
        response = api_client.get("/catalog", params={"pageSize": 51})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_get_catalog_with_negative_min_price_returns_bad_request(
        self,
        api_client: TestClient,
    ) -> None:
        response = api_client.get("/catalog", params={"minPrice": -1})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    # ====================== TESTS - SORT ====================== #

    def test_get_catalog_sorts_by_price(self, api_client: TestClient) -> None:
        cheap = self._create_product(api_client, title="Cheap", unit_price=10.0)
        mid = self._create_product(api_client, title="Mid", unit_price=100.0)
        expensive = self._create_product(api_client, title="Expensive", unit_price=500.0)

        response = api_client.get("/catalog", params={"sort": "priceAsc"})
        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [cheap["id"], mid["id"], expensive["id"]]

        response = api_client.get("/catalog", params={"sort": "priceDesc"})
        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [expensive["id"], mid["id"], cheap["id"]]

    def test_get_catalog_with_invalid_sort_returns_bad_request(
        self,
        api_client: TestClient,
    ) -> None:
        response = api_client.get("/catalog", params={"sort": "not-a-sort"})
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    # ====================== TESTS - SEARCH RELEVANCE ====================== #

    def test_get_catalog_ranks_title_matches_above_description_matches(
        self,
        api_client: TestClient,
    ) -> None:
        title_match = self._create_product(
            api_client,
            title="Wireless headphones",
            description="A nice device.",
        )
        description_match = self._create_product(
            api_client,
            title="Generic gadget",
            description="headphones headphones headphones — perfect for headphones lovers.",
        )

        response = api_client.get("/catalog", params={"searchTerm": "headphones"})

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [title_match["id"], description_match["id"]]

    # ====================== TESTS - ADMIN STATUS FILTER ====================== #

    def test_get_catalog_excludes_admin_blocked_products(
        self,
        api_client: TestClient,
    ) -> None:
        visible = self._create_product(api_client, title="Visible")
        blocked = self._create_product(api_client, title="Blocked")
        self._block_product(api_client, blocked)

        response = api_client.get("/catalog")

        assert response.status_code == status.HTTP_200_OK
        ids = [item["id"] for item in response.json()["data"]]
        assert ids == [visible["id"]]

from fastapi import status
from fastapi.testclient import TestClient

from tests.fixtures.fake_orders_service import FakeOrdersService

BUYER_HEADERS = {
    "X-User-ID": "user-1",
    "X-User-Profile-ID": "buyer-1",
    "X-User-Role": "customer",
}
OTHER_BUYER_HEADERS = {
    "X-User-ID": "user-2",
    "X-User-Profile-ID": "buyer-2",
    "X-User-Role": "customer",
}


def _create_payload(
    order_id: str = "order-1",
    product_id: str = "product-1",
    score: int = 5,
    comment: str | None = "great product",
) -> dict:
    return {
        "orderId": order_id,
        "productId": product_id,
        "score": score,
        "comment": comment,
    }


class TestCreateProductReview:
    def test_creates_a_product_review(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/product-reviews",
            json=_create_payload(),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_201_CREATED
        body = response.json()["data"]
        assert body["orderId"] == "order-1"
        assert body["productId"] == "product-1"
        assert body["buyerProfileId"] == "buyer-1"
        assert body["score"] == 5
        assert body["comment"] == "great product"
        assert "id" in body
        assert "createdAt" in body

    def test_allows_null_comment(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/product-reviews",
            json=_create_payload(comment=None),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert response.json()["data"]["comment"] is None

    def test_rejects_score_above_5(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/product-reviews",
            json=_create_payload(score=6),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_score_below_1(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/product-reviews",
            json=_create_payload(score=0),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_empty_order_id(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/product-reviews",
            json=_create_payload(order_id=""),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_comment_too_long(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/product-reviews",
            json=_create_payload(comment="x" * 1001),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_duplicate_review_for_same_order_product_buyer(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/product-reviews",
            json=_create_payload(),
            headers=BUYER_HEADERS,
        )

        response = api_client.post(
            "/product-reviews",
            json=_create_payload(),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_409_CONFLICT

    def test_rejects_review_when_order_is_not_delivered(
        self, api_client: TestClient, fake_orders_service: FakeOrdersService
    ) -> None:
        fake_orders_service.set_order_status("order-1", "CONFIRMED")

        response = api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1"),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_409_CONFLICT

    def test_rejects_review_when_order_does_not_exist(
        self, api_client: TestClient, fake_orders_service: FakeOrdersService
    ) -> None:
        fake_orders_service.set_order_status("order-1", None)

        response = api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1"),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_different_buyers_can_review_same_product_in_same_order(
        self, api_client: TestClient
    ) -> None:
        first = api_client.post(
            "/product-reviews",
            json=_create_payload(),
            headers=BUYER_HEADERS,
        )
        second = api_client.post(
            "/product-reviews",
            json=_create_payload(),
            headers=OTHER_BUYER_HEADERS,
        )

        assert first.status_code == status.HTTP_201_CREATED
        assert second.status_code == status.HTTP_201_CREATED


class TestListProductReviews:
    def test_returns_reviews_for_the_given_product(self, api_client: TestClient) -> None:
        api_client.post(
            "/product-reviews",
            json=_create_payload(product_id="product-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(product_id="product-1"),
            headers=OTHER_BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(product_id="product-2"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get("/product-reviews/product-1")

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 2
        assert all(item["productId"] == "product-1" for item in body["data"])
        assert body["pagination"] == {
            "page": 1,
            "pageSize": 20,
            "total": 2,
            "totalPages": 1,
            "hasMore": False,
        }

    def test_returns_empty_list_when_product_has_no_reviews(self, api_client: TestClient) -> None:
        response = api_client.get("/product-reviews/product-without-reviews")

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert body["data"] == []
        assert body["pagination"] == {
            "page": 1,
            "pageSize": 20,
            "total": 0,
            "totalPages": 0,
            "hasMore": False,
        }

    def test_paginates_with_page_and_page_size(self, api_client: TestClient) -> None:
        for order_id in ("order-a", "order-b", "order-c"):
            api_client.post(
                "/product-reviews",
                json=_create_payload(order_id=order_id, product_id="product-1"),
                headers=BUYER_HEADERS,
            )

        first_page = api_client.get("/product-reviews/product-1?page=1&pageSize=2").json()
        second_page = api_client.get("/product-reviews/product-1?page=2&pageSize=2").json()

        assert len(first_page["data"]) == 2
        assert first_page["pagination"] == {
            "page": 1,
            "pageSize": 2,
            "total": 3,
            "totalPages": 2,
            "hasMore": True,
        }
        assert len(second_page["data"]) == 1
        assert second_page["pagination"] == {
            "page": 2,
            "pageSize": 2,
            "total": 3,
            "totalPages": 2,
            "hasMore": False,
        }
        first_page_ids = {item["id"] for item in first_page["data"]}
        assert second_page["data"][0]["id"] not in first_page_ids

    def test_rejects_page_size_above_max(self, api_client: TestClient) -> None:
        response = api_client.get("/product-reviews/product-1?pageSize=51")

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_page_below_one(self, api_client: TestClient) -> None:
        response = api_client.get("/product-reviews/product-1?page=0")

        assert response.status_code == status.HTTP_400_BAD_REQUEST


class TestListMyProductReviewsForOrder:
    def test_returns_the_buyers_reviews_for_the_order(self, api_client: TestClient) -> None:
        api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1", product_id="product-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1", product_id="product-2"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get(
            "/product-reviews/by-order/order-1",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 2
        assert all(item["orderId"] == "order-1" for item in body["data"])
        assert all(item["buyerProfileId"] == "buyer-1" for item in body["data"])
        assert {item["productId"] for item in body["data"]} == {"product-1", "product-2"}

    def test_returns_empty_list_when_buyer_has_no_reviews_for_the_order(
        self, api_client: TestClient
    ) -> None:
        response = api_client.get(
            "/product-reviews/by-order/order-without-reviews",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_only_returns_the_authenticated_buyers_reviews(self, api_client: TestClient) -> None:
        api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1", product_id="product-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1", product_id="product-1"),
            headers=OTHER_BUYER_HEADERS,
        )

        response = api_client.get(
            "/product-reviews/by-order/order-1",
            headers=OTHER_BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 1
        assert body["data"][0]["buyerProfileId"] == "buyer-2"

    def test_only_returns_reviews_for_the_given_order(self, api_client: TestClient) -> None:
        api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-1", product_id="product-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(order_id="order-2", product_id="product-1"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get(
            "/product-reviews/by-order/order-1",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 1
        assert body["data"][0]["orderId"] == "order-1"

    def test_requires_authentication(self, api_client: TestClient) -> None:
        response = api_client.get("/product-reviews/by-order/order-1")

        assert response.status_code == status.HTTP_400_BAD_REQUEST


class TestProductReviewRating:
    def test_returns_average_and_total_for_product_with_reviews(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/product-reviews",
            json=_create_payload(product_id="product-1", score=4),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(product_id="product-1", score=2),
            headers=OTHER_BUYER_HEADERS,
        )
        api_client.post(
            "/product-reviews",
            json=_create_payload(product_id="product-2", score=5),
            headers=BUYER_HEADERS,
        )

        response = api_client.get("/product-reviews/product-1/rating")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "averageScore": 3.0,
                "totalReviews": 2,
            }
        }

    def test_returns_zeros_when_product_has_no_reviews(self, api_client: TestClient) -> None:
        response = api_client.get("/product-reviews/product-without-reviews/rating")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "averageScore": 0.0,
                "totalReviews": 0,
            }
        }

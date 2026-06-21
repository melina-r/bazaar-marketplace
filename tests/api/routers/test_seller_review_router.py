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
    seller_id: str = "seller-1",
    score: int = 5,
    comment: str | None = "great seller",
) -> dict:
    return {
        "orderId": order_id,
        "sellerId": seller_id,
        "score": score,
        "comment": comment,
    }


class TestCreateSellerReview:
    def test_creates_a_seller_review(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_201_CREATED
        body = response.json()["data"]
        assert body["orderId"] == "order-1"
        assert body["sellerId"] == "seller-1"
        assert body["buyerProfileId"] == "buyer-1"
        assert body["score"] == 5
        assert body["comment"] == "great seller"
        assert "id" in body
        assert "createdAt" in body

    def test_allows_null_comment(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(comment=None),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert response.json()["data"]["comment"] is None

    def test_rejects_score_above_5(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(score=6),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_score_below_1(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(score=0),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_empty_order_id(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id=""),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_empty_seller_id(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id=""),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_missing_order_id(self, api_client: TestClient) -> None:
        payload = _create_payload()
        del payload["orderId"]

        response = api_client.post(
            "/seller-reviews",
            json=payload,
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_missing_seller_id(self, api_client: TestClient) -> None:
        payload = _create_payload()
        del payload["sellerId"]

        response = api_client.post(
            "/seller-reviews",
            json=payload,
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_missing_score(self, api_client: TestClient) -> None:
        payload = _create_payload()
        del payload["score"]

        response = api_client.post(
            "/seller-reviews",
            json=payload,
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_request_without_auth_headers(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_comment_too_long(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(comment="x" * 1001),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_review_when_order_is_not_delivered(
        self, api_client: TestClient, fake_orders_service: FakeOrdersService
    ) -> None:
        fake_orders_service.set_order_status("order-1", "CONFIRMED")

        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1"),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_409_CONFLICT

    def test_rejects_review_when_order_does_not_exist(
        self, api_client: TestClient, fake_orders_service: FakeOrdersService
    ) -> None:
        fake_orders_service.set_order_status("order-1", None)

        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1"),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_rejects_duplicate_review_for_same_order_seller_and_buyer(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )

        response = api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_409_CONFLICT

    def test_allows_reviews_for_different_sellers_in_same_order(
        self, api_client: TestClient
    ) -> None:
        first = api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )
        second = api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-2"),
            headers=BUYER_HEADERS,
        )

        assert first.status_code == status.HTTP_201_CREATED
        assert second.status_code == status.HTTP_201_CREATED

    def test_different_buyers_can_review_same_seller_in_same_order(
        self, api_client: TestClient
    ) -> None:
        first = api_client.post(
            "/seller-reviews",
            json=_create_payload(),
            headers=BUYER_HEADERS,
        )
        second = api_client.post(
            "/seller-reviews",
            json=_create_payload(),
            headers=OTHER_BUYER_HEADERS,
        )

        assert first.status_code == status.HTTP_201_CREATED
        assert second.status_code == status.HTTP_201_CREATED


class TestListSellerReviews:
    def test_returns_reviews_for_the_given_seller(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1", order_id="order-2"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-2"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get("/seller-reviews/seller-1")

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 2
        assert all(item["sellerId"] == "seller-1" for item in body["data"])
        assert body["pagination"] == {
            "page": 1,
            "pageSize": 20,
            "total": 2,
            "totalPages": 1,
            "hasMore": False,
        }

    def test_returns_empty_list_when_seller_has_no_reviews(self, api_client: TestClient) -> None:
        response = api_client.get("/seller-reviews/seller-without-reviews")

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
                "/seller-reviews",
                json=_create_payload(order_id=order_id, seller_id="seller-1"),
                headers=BUYER_HEADERS,
            )

        first_page = api_client.get("/seller-reviews/seller-1?page=1&pageSize=2").json()
        second_page = api_client.get("/seller-reviews/seller-1?page=2&pageSize=2").json()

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

    def test_returns_reviews_ordered_by_newest_first(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-first", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-second", seller_id="seller-1"),
            headers=OTHER_BUYER_HEADERS,
        )

        response = api_client.get("/seller-reviews/seller-1")

        body = response.json()
        assert body["data"][0]["orderId"] == "order-second"
        assert body["data"][1]["orderId"] == "order-first"

    def test_returns_empty_data_for_page_beyond_total(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get("/seller-reviews/seller-1?page=999")

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert body["data"] == []
        assert body["pagination"]["total"] == 1
        assert body["pagination"]["page"] == 999

    def test_rejects_page_size_above_max(self, api_client: TestClient) -> None:
        response = api_client.get("/seller-reviews/seller-1?pageSize=51")

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_rejects_page_below_one(self, api_client: TestClient) -> None:
        response = api_client.get("/seller-reviews/seller-1?page=0")

        assert response.status_code == status.HTTP_400_BAD_REQUEST


class TestListMySellerReviewsForOrder:
    def test_returns_the_buyers_review_for_the_order(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get(
            "/seller-reviews/by-order/order-1",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 1
        assert body["data"][0]["orderId"] == "order-1"
        assert body["data"][0]["sellerId"] == "seller-1"
        assert body["data"][0]["buyerProfileId"] == "buyer-1"

    def test_returns_all_seller_reviews_for_a_multi_seller_order(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-2"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get(
            "/seller-reviews/by-order/order-1",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 2
        assert {item["sellerId"] for item in body["data"]} == {"seller-1", "seller-2"}
        assert all(item["orderId"] == "order-1" for item in body["data"])

    def test_returns_empty_list_when_buyer_has_no_reviews_for_the_order(
        self, api_client: TestClient
    ) -> None:
        response = api_client.get(
            "/seller-reviews/by-order/order-without-reviews",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"] == []

    def test_only_returns_the_authenticated_buyers_reviews(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=OTHER_BUYER_HEADERS,
        )

        response = api_client.get(
            "/seller-reviews/by-order/order-1",
            headers=OTHER_BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 1
        assert body["data"][0]["buyerProfileId"] == "buyer-2"

    def test_only_returns_reviews_for_the_given_order(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-1", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(order_id="order-2", seller_id="seller-1"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get(
            "/seller-reviews/by-order/order-1",
            headers=BUYER_HEADERS,
        )

        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert len(body["data"]) == 1
        assert body["data"][0]["orderId"] == "order-1"

    def test_requires_authentication(self, api_client: TestClient) -> None:
        response = api_client.get("/seller-reviews/by-order/order-1")

        assert response.status_code == status.HTTP_400_BAD_REQUEST


class TestSellerReviewRating:
    def test_returns_average_and_total_for_seller_with_reviews(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1", score=4),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1", score=2, order_id="order-2"),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-2", score=5),
            headers=BUYER_HEADERS,
        )

        response = api_client.get("/seller-reviews/seller-1/rating")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "averageScore": 3.0,
                "totalReviews": 2,
            }
        }

    def test_returns_decimal_average_score(self, api_client: TestClient) -> None:
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1", score=3),
            headers=BUYER_HEADERS,
        )
        api_client.post(
            "/seller-reviews",
            json=_create_payload(seller_id="seller-1", score=4, order_id="order-2"),
            headers=BUYER_HEADERS,
        )

        response = api_client.get("/seller-reviews/seller-1/rating")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "averageScore": 3.5,
                "totalReviews": 2,
            }
        }

    def test_returns_zeros_when_seller_has_no_reviews(self, api_client: TestClient) -> None:
        response = api_client.get("/seller-reviews/seller-without-reviews/rating")

        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "data": {
                "averageScore": 0.0,
                "totalReviews": 0,
            }
        }

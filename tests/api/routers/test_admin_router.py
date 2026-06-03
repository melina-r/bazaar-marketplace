from collections.abc import Callable

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock

from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL
from tests.test_resources.response_builders.cart_api import CartAPIResponseBuilder
from tests.test_resources.response_builders.payments_api import PaymentsAPIResponseBuilder
from tests.test_resources.response_builders.products_stock_api import (
    ProductsStockAPIResponseBuilder,
)


@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")
class TestAdminRouter:
    # ====================== ACCESSING ====================== #

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _customer_headers(self) -> dict:
        return {
            "X-User-ID": self._user_id(),
            "X-User-Role": self._role(),
        }

    def _another_user_id(self) -> str:
        return "jtyj812a1692b3c4d5e6f7g8h9i0"

    def _another_customer_headers(self) -> dict:
        return {
            "X-User-ID": self._another_user_id(),
            "X-User-Role": self._role(),
        }

    def _admin_headers(self) -> dict:
        return {
            "X-User-ID": "admin_user_id",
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

    # ====================== TESTS - ADMIN GET USER PROFILES ====================== #

    def test_admin_get_user_profiles_without_user_profiles(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/admin/user-profiles?page=1&pageSize=10",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles?page=1&pageSize=10"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [],
            "page": 1,
            "pageSize": 10,
            "count": 0,
        }

    def test_admin_get_user_profiles_with_user_profiles(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]
        created_at = response.json()["data"]["createdAt"]
        updated_at = response.json()["data"]["updatedAt"]

        response = api_client.get(
            "/admin/user-profiles?page=1&pageSize=10",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles?page=1&pageSize=10"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                {
                    "id": user_profile_id,
                    "userId": self._user_id(),
                    "username": "jperez",
                    "email": "jperez@mail.com",
                    "firstName": "Juan",
                    "lastName": "Perez",
                    "imageUri": "http://example.com/image.jpg",
                    "dni": "41234567",
                    "location": "Buenos Aires",
                    "createdAt": created_at,
                    "updatedAt": updated_at,
                    "isBlocked": False,
                }
            ],
            "page": 1,
            "pageSize": 10,
            "count": 1,
        }

    def test_admin_get_user_profiles_with_no_query_params(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]
        created_at = response.json()["data"]["createdAt"]
        updated_at = response.json()["data"]["updatedAt"]

        response = api_client.get(
            "/admin/user-profiles",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                {
                    "id": user_profile_id,
                    "userId": self._user_id(),
                    "username": "jperez",
                    "email": "jperez@mail.com",
                    "firstName": "Juan",
                    "lastName": "Perez",
                    "imageUri": "http://example.com/image.jpg",
                    "dni": "41234567",
                    "location": "Buenos Aires",
                    "createdAt": created_at,
                    "updatedAt": updated_at,
                    "isBlocked": False,
                }
            ],
            "page": 1,
            "pageSize": 20,
            "count": 1,
        }

    def test_admin_get_user_profles_with_pagination(self, api_client: TestClient) -> None:
        user_profile_data_1 = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }
        user_profile_data_2 = {
            "username": "plopez",
            "email": "plopez@mail.com",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234568",
            "location": "Mendoza",
        }

        response = api_client.post(
            "/user-profiles",
            json=user_profile_data_1,
            headers=self._customer_headers(),
        )

        user_profile_id_1 = response.json()["data"]["id"]
        created_at_1 = response.json()["data"]["createdAt"]
        updated_at_1 = response.json()["data"]["updatedAt"]

        response = api_client.post(
            "/user-profiles",
            json=user_profile_data_2,
            headers=self._another_customer_headers(),
        )

        user_profile_id_2 = response.json()["data"]["id"]
        created_at_2 = response.json()["data"]["createdAt"]
        updated_at_2 = response.json()["data"]["updatedAt"]

        response = api_client.get(
            "/admin/user-profiles?page=1&pageSize=1",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles?page=1&pageSize=1"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                {
                    "id": user_profile_id_2,
                    "userId": self._another_user_id(),
                    "username": user_profile_data_2["username"],
                    "email": user_profile_data_2["email"],
                    "firstName": user_profile_data_2["firstName"],
                    "lastName": user_profile_data_2["lastName"],
                    "imageUri": user_profile_data_2["imageUri"],
                    "dni": user_profile_data_2["dni"],
                    "location": user_profile_data_2["location"],
                    "createdAt": created_at_2,
                    "updatedAt": updated_at_2,
                    "isBlocked": False,
                }
            ],
            "page": 1,
            "pageSize": 1,
            "count": 2,
        }

        response = api_client.get(
            "/admin/user-profiles?page=2&pageSize=1",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles?page=2&pageSize=1"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": [
                {
                    "id": user_profile_id_1,
                    "userId": self._user_id(),
                    "username": user_profile_data_1["username"],
                    "email": user_profile_data_1["email"],
                    "firstName": user_profile_data_1["firstName"],
                    "lastName": user_profile_data_1["lastName"],
                    "imageUri": user_profile_data_1["imageUri"],
                    "dni": user_profile_data_1["dni"],
                    "location": user_profile_data_1["location"],
                    "createdAt": created_at_1,
                    "updatedAt": updated_at_1,
                    "isBlocked": False,
                }
            ],
            "page": 2,
            "pageSize": 1,
            "count": 2,
        }

    def test_admin_get_user_profiles_is_blocked_false_for_active_profile(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/user-profiles",
            json={"username": "jperez", "email": "jperez@mail.com"},
            headers=self._customer_headers(),
        )

        response = api_client.get("/admin/user-profiles", headers=self._admin_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"][0]["isBlocked"] is False

    def test_admin_get_user_profiles_is_blocked_true_for_blocked_profile(
        self, api_client: TestClient
    ) -> None:
        create_response = api_client.post(
            "/user-profiles",
            json={"username": "jperez", "email": "jperez@mail.com"},
            headers=self._customer_headers(),
        )
        user_profile_id = create_response.json()["data"]["id"]

        api_client.post(
            f"/admin/user-profiles/{user_profile_id}/block",
            headers=self._admin_headers(),
        )

        response = api_client.get("/admin/user-profiles", headers=self._admin_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"][0]["isBlocked"] is True

    def test_admin_get_user_profiles_forbidden_with_non_admin_user(
        self, api_client: TestClient
    ) -> None:
        response = api_client.get(
            "/admin/user-profiles",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": "/admin/user-profiles",
        }

    # ====================== TESTS - ADMIN BLOCK USER PROFILES ====================== #

    def test_admin_block_user_profile(
        self,
        api_client: TestClient,
        httpx_mock: HTTPXMock,
        mock_products_block: Callable[..., str],
    ) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]

        products_url = mock_products_block(user_profile_id)

        response = api_client.post(
            f"/admin/user-profiles/{user_profile_id}/block",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles/{user_profile_id}/block"
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.content == b""

        outbound = httpx_mock.get_requests(url=products_url, method="POST")
        assert len(outbound) == 1
        assert outbound[0].headers["X-User-ID"] == "admin_user_id"
        assert outbound[0].headers["X-User-Role"] == UserRole.ADMIN

    def test_admin_block_user_profile_not_found(self, api_client: TestClient) -> None:
        non_existent_user_profile_id = 9999

        response = api_client.post(
            f"/admin/user-profiles/{non_existent_user_profile_id}/block",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/admin/user-profiles/{non_existent_user_profile_id}/block"
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": f"User profile '{non_existent_user_profile_id}' not found",
            "instance": f"/admin/user-profiles/{non_existent_user_profile_id}/block",
        }

    def test_admin_block_user_profile_forbidden(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]

        response = api_client.post(
            f"/admin/user-profiles/{user_profile_id}/block",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles/{user_profile_id}/block"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": f"/admin/user-profiles/{user_profile_id}/block",
        }

    def test_admin_block_its_own_user_profile_forbidden(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "admin_user",
            "email": "admin@email.com",
            "firstName": "Admin",
            "lastName": "User",
            "imageUri": "http://example.com/admin_image.jpg",
            "dni": "41234569",
            "location": "Admin City",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._admin_headers(),
        )

        user_profile_id = response.json()["data"]["id"]

        response = api_client.post(
            f"/admin/user-profiles/{user_profile_id}/block",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles/{user_profile_id}/block"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admins cannot block their own user profile",
            "instance": f"/admin/user-profiles/{user_profile_id}/block",
        }

    def test_admin_activate_user_profile(
        self,
        api_client: TestClient,
        httpx_mock: HTTPXMock,
        mock_products_activate: Callable[..., str],
    ) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]

        products_url = mock_products_activate(user_profile_id)

        response = api_client.post(
            f"/admin/user-profiles/{user_profile_id}/activate",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles/{user_profile_id}/activate"
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert response.content == b""

        outbound = httpx_mock.get_requests(url=products_url, method="POST")
        assert len(outbound) == 1
        assert outbound[0].headers["X-User-ID"] == "admin_user_id"
        assert outbound[0].headers["X-User-Role"] == UserRole.ADMIN

    def test_admin_activate_user_profile_not_found(self, api_client: TestClient) -> None:
        non_existent_user_profile_id = 9999

        response = api_client.post(
            f"/admin/user-profiles/{non_existent_user_profile_id}/activate",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/admin/user-profiles/{non_existent_user_profile_id}/activate"
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": f"User profile '{non_existent_user_profile_id}' not found",
            "instance": f"/admin/user-profiles/{non_existent_user_profile_id}/activate",
        }

    def test_admin_activate_user_profile_forbidden(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]

        response = api_client.post(
            f"/admin/user-profiles/{user_profile_id}/activate",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/admin/user-profiles/{user_profile_id}/activate"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": f"/admin/user-profiles/{user_profile_id}/activate",
        }

    def test_admin_block_user_profile_propagates_products_service_failure(
        self,
        api_client: TestClient,
        mock_products_block: Callable[..., str],
    ) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        user_profile_id = response.json()["data"]["id"]

        mock_products_block(user_profile_id, status_code=500)

        response = api_client.post(
            f"/admin/user-profiles/{user_profile_id}/block",
            headers=self._admin_headers(),
        )

        assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json()["status"] == status.HTTP_503_SERVICE_UNAVAILABLE
        assert response.json()["title"] == "Service Unavailable"
        assert "products service" in response.json()["detail"].lower()


class TestAdminOrderRouter:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(
        self,
        cart_api: CartAPIResponseBuilder,
        products_api: ProductsStockAPIResponseBuilder,
        payments_api: PaymentsAPIResponseBuilder,
        api_client: TestClient,
    ) -> None:
        self._cart_api = cart_api
        self._products_api = products_api
        self._payments_api = payments_api
        self._client = api_client

    # ====================== HELPERS ====================== #

    def _buyer_headers(self, profile_id: str = "buyer_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "customer",
        }

    def _admin_headers(self, profile_id: str = "admin_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{profile_id}",
            "X-User-Profile-ID": profile_id,
            "X-User-Role": "admin",
        }

    def _seller_headers(self, seller_id: str = "seller_001") -> dict[str, str]:
        return {
            "X-User-ID": f"uid_{seller_id}",
            "X-User-Profile-ID": seller_id,
            "X-User-Role": "customer",
        }

    def _confirmed_order_id(self, mock_cart_clear: Callable, buyer_id: str = "buyer_001") -> int:
        resp = self._client.post(
            "/orders/checkout",
            json={
                "shippingAddress": "Av. Corrientes 1234, CABA",
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._buyer_headers(buyer_id),
        )
        order_id: int = resp.json()["orderId"]
        mock_cart_clear()
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json={"eventId": "setup", "result": "CONFIRMED"},
        )
        return order_id

    def _rejected_order_id(self, mock_stock_release: Callable, buyer_id: str = "buyer_002") -> int:
        resp = self._client.post(
            "/orders/checkout",
            json={
                "shippingAddress": "Av. Corrientes 1234, CABA",
                "successUrl": "https://example.com/success",
                "cancelUrl": "https://example.com/cancel",
            },
            headers=self._buyer_headers(buyer_id),
        )
        order_id: int = resp.json()["orderId"]
        mock_stock_release(order_id)
        self._client.post(
            f"/internal/orders/{order_id}/payment-callback",
            json={"eventId": "setup", "result": "REJECTED"},
        )
        return order_id

    def _fulfillment_id_for(self, order_id: int, seller_id: str = "seller_001") -> int:
        resp = self._client.get(f"/admin/orders/{order_id}", headers=self._admin_headers())
        return int(next(f["id"] for f in resp.json()["fulfillments"] if f["sellerId"] == seller_id))

    # ====================== TESTS - GET /admin/orders ====================== #

    def test_admin_list_orders_returns_200_with_all_orders_across_buyers(
        self, mock_cart_clear: Callable, mock_stock_release: Callable
    ) -> None:
        self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        self._rejected_order_id(mock_stock_release, buyer_id="buyer_002")

        response = self._client.get("/admin/orders", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": response.json()["data"],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 2,
                "totalPages": 1,
                "hasMore": False,
            },
        }
        assert {order["buyerId"] for order in response.json()["data"]} == {"buyer_001", "buyer_002"}

    def test_admin_list_orders_filters_by_status(
        self, mock_cart_clear: Callable, mock_stock_release: Callable
    ) -> None:
        confirmed_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")
        self._rejected_order_id(mock_stock_release, buyer_id="buyer_002")

        response = self._client.get("/admin/orders?status=CONFIRMED", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders?status=CONFIRMED"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "data": [
                {
                    "id": confirmed_id,
                    "buyerId": "buyer_001",
                    "totalAmount": response.json()["data"][0]["totalAmount"],
                    "status": "CONFIRMED",
                    "createdAt": response.json()["data"][0]["createdAt"],
                }
            ],
            "pagination": {
                "page": 1,
                "pageSize": 20,
                "total": 1,
                "totalPages": 1,
                "hasMore": False,
            },
        }

    def test_admin_list_orders_returns_403_when_not_admin(self) -> None:
        response = self._client.get("/admin/orders", headers=self._buyer_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": "/admin/orders",
        }

    # ====================== TESTS - GET /admin/orders/{id} ====================== #

    def test_admin_get_order_returns_200_with_full_detail(self, mock_cart_clear: Callable) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_007")

        response = self._client.get(f"/admin/orders/{order_id}", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "id": order_id,
            "buyerId": "buyer_007",
            "totalAmount": response.json()["totalAmount"],
            "status": "CONFIRMED",
            "shippingAddress": "Av. Corrientes 1234, CABA",
            "createdAt": response.json()["createdAt"],
            "updatedAt": response.json()["updatedAt"],
            "items": response.json()["items"],
            "fulfillments": response.json()["fulfillments"],
        }
        assert response.json()["items"][0]["sellerId"] == "seller_001"
        assert response.json()["fulfillments"][0]["sellerId"] == "seller_001"

    def test_admin_get_order_returns_404_when_does_not_exist(self) -> None:
        response = self._client.get("/admin/orders/9999", headers=self._admin_headers())

        assert response.url == f"{APPLICATION_URL}/admin/orders/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "Order 9999 not found",
            "instance": "/admin/orders/9999",
        }

    def test_admin_get_order_returns_403_when_not_admin(self, mock_cart_clear: Callable) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear, buyer_id="buyer_001")

        response = self._client.get(
            f"/admin/orders/{order_id}", headers=self._buyer_headers("buyer_001")
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": f"/admin/orders/{order_id}",
        }

    # ====================== TESTS - GET /admin/orders/{id}/history ====================== #

    def test_admin_get_order_history_returns_200_with_merged_timeline(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear)
        fulfillment_id = self._fulfillment_id_for(order_id)
        self._client.put(f"/fulfillments/{fulfillment_id}/prepare", headers=self._seller_headers())

        response = self._client.get(
            f"/admin/orders/{order_id}/history", headers=self._admin_headers()
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}/history"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == {
            "events": [
                {
                    "level": "fulfillment",
                    "fromStatus": "CONFIRMED",
                    "toStatus": "PREPARING",
                    "actorType": response.json()["events"][0]["actorType"],
                    "actorId": response.json()["events"][0]["actorId"],
                    "createdAt": response.json()["events"][0]["createdAt"],
                },
                {
                    "level": "order",
                    "fromStatus": "PENDING",
                    "toStatus": "CONFIRMED",
                    "actorType": response.json()["events"][1]["actorType"],
                    "actorId": response.json()["events"][1]["actorId"],
                    "createdAt": response.json()["events"][1]["createdAt"],
                },
            ]
        }

    def test_admin_get_order_history_returns_403_when_not_admin(
        self, mock_cart_clear: Callable
    ) -> None:
        order_id = self._confirmed_order_id(mock_cart_clear)

        response = self._client.get(
            f"/admin/orders/{order_id}/history", headers=self._buyer_headers()
        )

        assert response.url == f"{APPLICATION_URL}/admin/orders/{order_id}/history"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"
        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "Admin role required",
            "instance": f"/admin/orders/{order_id}/history",
        }

from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL


class TestUserProfileRouter:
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

    def _customer_headers_without_user_id(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-ID"]
        return headers

    def _customer_headers_without_user_role(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-Role"]
        return headers

    # ====================== TESTS - CREATE USER PROFILE ====================== #

    def test_create_user_profile_successfully(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
            "description": "Vendo electrónica reacondicionada",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        assert "userId" in response.json()["data"]
        assert response.json() == {
            "data": {
                "id": response.json()["data"]["id"],
                "userId": self._user_id(),
                "username": create_user_profile_request["username"],
                "email": create_user_profile_request["email"],
                "firstName": create_user_profile_request["firstName"],
                "lastName": create_user_profile_request["lastName"],
                "imageUri": create_user_profile_request["imageUri"],
                "dni": create_user_profile_request["dni"],
                "location": create_user_profile_request["location"],
                "description": create_user_profile_request["description"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
                "isBlocked": False,
            }
        }
        assert response.json()["data"]["id"] is not None
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_create_user_profile_without_payload(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/user-profiles",
            json={},
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": response.json()["data"]["id"],
                "userId": self._user_id(),
                "username": "",
                "email": "",
                "firstName": "",
                "lastName": "",
                "imageUri": "",
                "dni": "",
                "location": "",
                "description": "",
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
                "isBlocked": False,
            }
        }
        assert response.json()["data"]["id"] is not None
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_create_user_profile_for_same_user_id_twice(self, api_client: TestClient) -> None:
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

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_409_CONFLICT
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Conflict",
            "status": status.HTTP_409_CONFLICT,
            "detail": f"User profile for user_id '{self._user_id()}' already exists",
            "instance": "/user-profiles",
        }

    def test_create_user_profile_missing_user_id_header(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers_without_user_id(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-ID: Field required",
            "instance": "/user-profiles",
        }

    def test_create_user_profile_missing_user_role_header(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers_without_user_role(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Role: Field required",
            "instance": "/user-profiles",
        }

    # ====================== TESTS - UPDATE USER PROFILE ====================== #

    def test_update_user_profile_successfully(self, api_client: TestClient) -> None:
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

        update_user_profile_request = {
            "username": "plopez",
            "email": "plopez@mail.com",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
            "description": "Atención personalizada y envíos a todo el país",
        }

        response = api_client.put(
            f"/user-profiles/{user_profile_id}",
            data=update_user_profile_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": user_profile_id,
                "userId": self._user_id(),
                "username": update_user_profile_request["username"],
                "email": update_user_profile_request["email"],
                "firstName": update_user_profile_request["firstName"],
                "lastName": update_user_profile_request["lastName"],
                "imageUri": update_user_profile_request["imageUri"],
                "dni": update_user_profile_request["dni"],
                "location": update_user_profile_request["location"],
                "description": update_user_profile_request["description"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
                "isBlocked": False,
            }
        }
        assert response.json()["data"]["createdAt"] == created_at
        assert response.json()["data"]["updatedAt"] != updated_at

    def test_update_user_profile_not_found(self, api_client: TestClient) -> None:
        update_user_profile_request = {
            "username": "plopez",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
        }

        non_existing_user_profile_id = 9999
        response = api_client.put(
            f"/user-profiles/{non_existing_user_profile_id}",
            data=update_user_profile_request,
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "User profile '9999' not found",
            "instance": "/user-profiles/9999",
        }

    def test_update_user_profile_not_belonging_to_user(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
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

        update_user_profile_request = {
            "username": "plopez",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
        }

        response = api_client.put(
            f"/user-profiles/{user_profile_id}",
            data=update_user_profile_request,
            headers=self._another_customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": f"Not allowed to update user profile '{user_profile_id}'",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_update_user_profile_missing_user_id_header(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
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

        update_user_profile_request = {
            "username": "plopez",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
        }

        response = api_client.put(
            f"/user-profiles/{user_profile_id}",
            data=update_user_profile_request,
            headers=self._customer_headers_without_user_id(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-ID: Field required",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_update_user_profile_missing_user_role_header(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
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

        update_user_profile_request = {
            "username": "plopez",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
        }

        response = api_client.put(
            f"/user-profiles/{user_profile_id}",
            data=update_user_profile_request,
            headers=self._customer_headers_without_user_role(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Role: Field required",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    # ====================== TESTS - GET USER PROFILE ====================== #

    def test_get_user_profile_by_user_profile_id_successfully(self, api_client: TestClient) -> None:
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

        response = api_client.get(
            f"/user-profiles/{user_profile_id}",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        response_data = response.json()["data"]
        assert response_data["id"] == user_profile_id
        assert response_data["username"] == create_user_profile_request["username"]
        assert response_data["firstName"] == create_user_profile_request["firstName"]
        assert response_data["lastName"] == create_user_profile_request["lastName"]
        assert response_data["imageUri"] == create_user_profile_request["imageUri"]
        assert "since" in response_data

    def test_get_user_profile_by_user_profile_id_not_found(self, api_client: TestClient) -> None:
        non_existing_user_profile_id = 9999
        response = api_client.get(
            f"/user-profiles/{non_existing_user_profile_id}",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/9999"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "User profile '9999' not found",
            "instance": "/user-profiles/9999",
        }

    def test_get_user_profile_by_user_profile_id_missing_user_id_header(
        self, api_client: TestClient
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

        response = api_client.get(
            f"/user-profiles/{user_profile_id}",
            headers=self._customer_headers_without_user_id(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-ID: Field required",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_get_user_profile_by_user_profile_id_missing_user_role_header(
        self, api_client: TestClient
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

        response = api_client.get(
            f"/user-profiles/{user_profile_id}",
            headers=self._customer_headers_without_user_role(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Role: Field required",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_get_user_profile_by_user_successfully(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
            "description": "Vendo electrónica reacondicionada",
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
            "/user-profiles/me",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": user_profile_id,
                "userId": self._user_id(),
                "username": create_user_profile_request["username"],
                "email": create_user_profile_request["email"],
                "firstName": create_user_profile_request["firstName"],
                "lastName": create_user_profile_request["lastName"],
                "imageUri": create_user_profile_request["imageUri"],
                "dni": create_user_profile_request["dni"],
                "location": create_user_profile_request["location"],
                "description": create_user_profile_request["description"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
                "isBlocked": False,
            }
        }
        assert response.json()["data"]["createdAt"] == created_at
        assert response.json()["data"]["updatedAt"] == updated_at

    def test_get_user_profile_me_is_blocked_false_for_active_profile(
        self, api_client: TestClient
    ) -> None:
        api_client.post(
            "/user-profiles",
            json={"username": "jperez", "email": "jperez@mail.com"},
            headers=self._customer_headers(),
        )

        response = api_client.get("/user-profiles/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["isBlocked"] is False

    def test_get_user_profile_me_is_blocked_true_after_admin_blocks(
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
            headers={"X-User-ID": "admin_user_id", "X-User-Role": "admin"},
        )

        response = api_client.get("/user-profiles/me", headers=self._customer_headers())

        assert response.status_code == status.HTTP_200_OK
        assert response.json()["data"]["isBlocked"] is True

    def test_get_user_profile_by_user_not_found(self, api_client: TestClient) -> None:
        response = api_client.get(
            "/user-profiles/me",
            headers=self._customer_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/me"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": f"User profile with user_id '{self._user_id()}' not found",
            "instance": "/user-profiles/me",
        }

    def test_get_user_profile_by_user_missing_user_id_header(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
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

        response = api_client.get(
            "/user-profiles/me",
            headers=self._customer_headers_without_user_id(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/me"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-ID: Field required",
            "instance": "/user-profiles/me",
        }

    def test_get_user_profile_by_user_missing_user_role_header(
        self, api_client: TestClient
    ) -> None:
        create_user_profile_request = {
            "username": "jperez",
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

        response = api_client.get(
            "/user-profiles/me",
            headers=self._customer_headers_without_user_role(),
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/me"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "header -> X-User-Role: Field required",
            "instance": "/user-profiles/me",
        }

    # ====================== TESTS - GET USERNAME ====================== #

    def test_get_username_successfully(self, api_client: TestClient) -> None:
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

        response = api_client.get(
            f"/user-profiles/{user_profile_id}/username",
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}/username"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"
        assert response.json() == create_user_profile_request["username"]

    def test_get_username_not_found(self, api_client: TestClient) -> None:
        non_existing_user_profile_id = 9999
        response = api_client.get(
            f"/user-profiles/{non_existing_user_profile_id}/username",
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/9999/username"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": "User profile with profile_id '9999' not found",
            "instance": "/user-profiles/9999/username",
        }

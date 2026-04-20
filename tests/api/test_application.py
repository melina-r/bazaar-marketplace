from fastapi import status
from fastapi.testclient import TestClient

from app.main import app

APPLICATION_URL = "http://application:8080"


class TestApplication:
    # ====================== ACCESSING ====================== #

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _api_client(self) -> TestClient:
        return TestClient(
            app,
            base_url=APPLICATION_URL,
            follow_redirects=True,
        )

    # ====================== TESTS ====================== #

    def test_redirect_root_path_to_docs_endpoint(self) -> None:
        response = self._api_client().get("/")

        redirectResponse = response.history[0]
        assert redirectResponse.url == f"{APPLICATION_URL}/"
        assert redirectResponse.status_code == status.HTTP_307_TEMPORARY_REDIRECT

        assert response.url == f"{APPLICATION_URL}/docs"
        assert response.status_code == status.HTTP_200_OK

    # ====================== TESTS - HEALTH ====================== #

    def test_liveness(self) -> None:
        response = self._api_client().get("/livez")

        assert response.url == f"{APPLICATION_URL}/livez"
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {"status": "alive"}

    def test_readiness(self) -> None:
        response = self._api_client().get("/readyz")

        assert response.url == f"{APPLICATION_URL}/readyz"
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {"status": "ready"}

    # ====================== TESTS - CREATE USER PROFILE ====================== #

    def test_create_user_profile_successfully(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=headers,
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_201_CREATED
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": response.json()["data"]["id"],
                "username": create_user_profile_request["username"],
                "firstName": create_user_profile_request["firstName"],
                "lastName": create_user_profile_request["lastName"],
                "imageUri": create_user_profile_request["imageUri"],
                "dni": create_user_profile_request["dni"],
                "location": create_user_profile_request["location"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["id"] is not None
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_create_user_profile_missing_user_id_header(self) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles"
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Unauthorized",
            "status": status.HTTP_401_UNAUTHORIZED,
            "detail": "Falta el header obligatorio: X-End-User-ID",
            "instance": "/user-profiles",
        }

    # # ====================== TESTS - UPDATE USER PROFILE ====================== #

    def test_update_user_profile_successfully(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=headers,
        )

        user_profile_id = response.json()["data"]["id"]
        created_at = response.json()["data"]["createdAt"]
        updated_at = response.json()["data"]["updatedAt"]

        update_user_profile_request = {
            "username": "plopez",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
        }

        response = self._api_client().put(
            f"/user-profiles/{user_profile_id}",
            json=update_user_profile_request,
            headers=headers,
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": user_profile_id,
                "username": update_user_profile_request["username"],
                "firstName": update_user_profile_request["firstName"],
                "lastName": update_user_profile_request["lastName"],
                "imageUri": update_user_profile_request["imageUri"],
                "dni": update_user_profile_request["dni"],
                "location": update_user_profile_request["location"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["createdAt"] == created_at
        assert response.json()["data"]["updatedAt"] != updated_at

    def test_update_user_profile_not_found(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        update_user_profile_request = {
            "username": "plopez",
            "firstName": "Pedro",
            "lastName": "Lopez",
            "imageUri": "http://example.com.ar/image.jpg",
            "dni": "41234567",
            "location": "Mendoza",
        }

        non_existing_user_profile_id = 9999
        response = self._api_client().put(
            f"/user-profiles/{non_existing_user_profile_id}",
            json=update_user_profile_request,
            headers=headers,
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

    def test_update_user_profile_not_belonging_to_user(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=headers,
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

        response = self._api_client().put(
            f"/user-profiles/{user_profile_id}",
            json=update_user_profile_request,
            headers={"X-End-User-Id": "another-user-id"},
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": f"User profile '{user_profile_id}' not found",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_update_user_profile_missing_user_id_header(self) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers={"X-End-User-Id": self._user_id()},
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

        response = self._api_client().put(
            f"/user-profiles/{user_profile_id}",
            json=update_user_profile_request,
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Unauthorized",
            "status": status.HTTP_401_UNAUTHORIZED,
            "detail": "Falta el header obligatorio: X-End-User-ID",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    # # ====================== TESTS - GET USER PROFILE ====================== #

    def test_get_user_profile_by_user_profile_id_successfully(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=headers,
        )

        user_profile_id = response.json()["data"]["id"]

        response = self._api_client().get(
            f"/user-profiles/{user_profile_id}",
            headers=headers,
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": user_profile_id,
                "username": create_user_profile_request["username"],
                "firstName": create_user_profile_request["firstName"],
                "lastName": create_user_profile_request["lastName"],
                "imageUri": create_user_profile_request["imageUri"],
                "dni": create_user_profile_request["dni"],
                "location": create_user_profile_request["location"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_get_user_profile_by_user_profile_id_not_found(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        non_existing_user_profile_id = 9999
        response = self._api_client().get(
            f"/user-profiles/{non_existing_user_profile_id}",
            headers=headers,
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

    def test_get_user_profile_by_user_profile_id_not_belonging_to_user(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=headers,
        )

        user_profile_id = response.json()["data"]["id"]

        response = self._api_client().get(
            f"/user-profiles/{user_profile_id}",
            headers={"X-End-User-Id": "another-user-id"},
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_404_NOT_FOUND
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Not Found",
            "status": status.HTTP_404_NOT_FOUND,
            "detail": f"User profile '{user_profile_id}' not found",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_get_user_profile_by_user_profile_id_missing_user_id_header(self) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers={"X-End-User-Id": self._user_id()},
        )

        user_profile_id = response.json()["data"]["id"]

        response = self._api_client().get(
            f"/user-profiles/{user_profile_id}",
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Unauthorized",
            "status": status.HTTP_401_UNAUTHORIZED,
            "detail": "Falta el header obligatorio: X-End-User-ID",
            "instance": f"/user-profiles/{user_profile_id}",
        }

    def test_get_user_profile_by_user_id_successfully(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=headers,
        )

        user_profile_id = response.json()["data"]["id"]
        created_at = response.json()["data"]["createdAt"]
        updated_at = response.json()["data"]["updatedAt"]

        response = self._api_client().get(
            "/user-profiles/me",
            headers=headers,
        )

        assert response.url == f"{APPLICATION_URL}/user-profiles/me"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "data": {
                "id": user_profile_id,
                "username": create_user_profile_request["username"],
                "firstName": create_user_profile_request["firstName"],
                "lastName": create_user_profile_request["lastName"],
                "imageUri": create_user_profile_request["imageUri"],
                "dni": create_user_profile_request["dni"],
                "location": create_user_profile_request["location"],
                "createdAt": response.json()["data"]["createdAt"],
                "updatedAt": response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["createdAt"] == created_at
        assert response.json()["data"]["updatedAt"] == updated_at

    def test_get_user_profile_by_user_id_not_found(self) -> None:
        headers = {"X-End-User-Id": self._user_id()}

        response = self._api_client().get(
            "/user-profiles/me",
            headers=headers,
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

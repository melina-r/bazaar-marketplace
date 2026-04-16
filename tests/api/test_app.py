from fastapi import status
from fastapi.testclient import TestClient

from app.main import app

APPLICATION_URL = "http://application:8080"


class TestCommerceApplication:
    # ====================== ACCESSING ====================== #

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

    def test_health_check_endpoint(self) -> None:
        response = self._api_client().get("/health-check")

        assert response.url == f"{APPLICATION_URL}/health-check"
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {"healthy": True}

    # ====================== TESTS - CREATE USER PROFILE ====================== #

    def test_create_user_profile_successfully(self) -> None:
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
            headers={"X-End-User-Id": "firebase_uid_123"},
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

    def test_get_user_profile_successfully(self) -> None:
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
            headers={"X-End-User-Id": "firebase_uid_123"},
        )

        user_profile_id = response.json()["data"]["id"]

        get_response = self._api_client().get(f"/user-profiles/{user_profile_id}")

        assert get_response.url == f"{APPLICATION_URL}/user-profiles/{user_profile_id}"
        assert get_response.status_code == status.HTTP_200_OK
        assert get_response.headers["Content-Type"] == "application/json"

        assert get_response.json() == {
            "data": {
                "id": user_profile_id,
                "username": create_user_profile_request["username"],
                "firstName": create_user_profile_request["firstName"],
                "lastName": create_user_profile_request["lastName"],
                "imageUri": create_user_profile_request["imageUri"],
                "dni": create_user_profile_request["dni"],
                "location": create_user_profile_request["location"],
                "createdAt": get_response.json()["data"]["createdAt"],
                "updatedAt": get_response.json()["data"]["updatedAt"],
            }
        }
        assert response.json()["data"]["createdAt"] is not None
        assert response.json()["data"]["updatedAt"] is not None

    def test_get_my_user_profile_successfully(self) -> None:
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
            headers={"X-End-User-Id": "firebase_uid_123"},
        )

        my_response = self._api_client().get(
            "/user-profiles/me",
            headers={"X-End-User-Id": "firebase_uid_123"},
        )

        assert my_response.url == f"{APPLICATION_URL}/user-profiles/me"
        assert my_response.status_code == status.HTTP_200_OK
        assert my_response.headers["Content-Type"] == "application/json"
        assert my_response.json()["data"]["id"] == response.json()["data"]["id"]

    def test_get_my_user_profile_missing_header_returns_422(self) -> None:
        response = self._api_client().get("/user-profiles/me")
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    def test_get_my_user_profile_not_found_returns_404(self) -> None:
        response = self._api_client().get(
            "/user-profiles/me",
            headers={"X-End-User-Id": "firebase_uid_missing"},
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_create_user_profile_duplicate_auth_user_id_returns_409(self) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        first = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers={"X-End-User-Id": "firebase_uid_123"},
        )
        assert first.status_code == status.HTTP_201_CREATED

        second = self._api_client().post(
            "/user-profiles",
            json=create_user_profile_request,
            headers={"X-End-User-Id": "firebase_uid_123"},
        )
        assert second.status_code == status.HTTP_409_CONFLICT

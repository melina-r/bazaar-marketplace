from fastapi import status
from fastapi.testclient import TestClient

from app.main import app
from tests.test_case import TestCase

APPLICATION_URL = "http://application:8080"

api_client = TestClient(
    app,
    base_url=APPLICATION_URL,
    follow_redirects=True,
)


class TestCommerceApplication(TestCase):
    # ====================== TESTS ====================== #

    def test_redirect_root_path_to_docs_endpoint(self) -> None:
        response = api_client.get("/")

        redirectResponse = response.history[0]
        assert redirectResponse.url == f"{APPLICATION_URL}/"
        assert redirectResponse.status_code == status.HTTP_307_TEMPORARY_REDIRECT

        assert response.url == f"{APPLICATION_URL}/docs"
        assert response.status_code == status.HTTP_200_OK

    def test_health_check_endpoint(self) -> None:
        response = api_client.get("/health-check")

        assert response.url == f"{APPLICATION_URL}/health-check"
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {"healthy": True}

    # ====================== TESTS ====================== #

    def test_ping(self) -> None:
        response = api_client.get("/ping")
        assert response.status_code == 200
        assert response.json() == {"message": "pong"}

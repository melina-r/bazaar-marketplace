from fastapi import status
from fastapi.testclient import TestClient

from app.main import app

APPLICATION_URL = "http://application:8080"


class TestApplication:
    # ====================== ACCESSING ====================== #

    def _api_client(self) -> TestClient:
        return TestClient(
            app,
            base_url=APPLICATION_URL,
            follow_redirects=True,
        )

    # ====================== TESTS - DOCS ====================== #

    def test_redirect_root_path_to_docs_endpoint(self) -> None:
        response = self._api_client().get("/")

        redirectResponse = response.history[0]
        assert redirectResponse.url == f"{APPLICATION_URL}/"
        assert redirectResponse.status_code == status.HTTP_307_TEMPORARY_REDIRECT

        assert response.url == f"{APPLICATION_URL}/docs"
        assert response.status_code == status.HTTP_200_OK

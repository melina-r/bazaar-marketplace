from fastapi import status
from fastapi.testclient import TestClient

from tests.conftest import APPLICATION_URL


class TestApplication:
    # ====================== TESTS - DOCS ====================== #

    def test_redirect_root_path_to_docs_endpoint(self, api_client: TestClient) -> None:
        response = api_client.get("/")

        redirectResponse = response.history[0]
        assert redirectResponse.url == f"{APPLICATION_URL}/"
        assert redirectResponse.status_code == status.HTTP_307_TEMPORARY_REDIRECT

        assert response.url == f"{APPLICATION_URL}/docs"
        assert response.status_code == status.HTTP_200_OK

    def test_docs_endpoint(self, api_client: TestClient) -> None:
        response = api_client.get("/docs")

        assert response.url == f"{APPLICATION_URL}/docs"
        assert response.status_code == status.HTTP_200_OK

    def test_redoc_endpoint(self, api_client: TestClient) -> None:
        response = api_client.get("/redoc")

        assert response.url == f"{APPLICATION_URL}/redoc"
        assert response.status_code == status.HTTP_200_OK

    def test_openapi_endpoint(self, api_client: TestClient) -> None:
        response = api_client.get("/openapi.json")

        assert response.url == f"{APPLICATION_URL}/openapi.json"
        assert response.status_code == status.HTTP_200_OK

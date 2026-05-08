from collections.abc import Generator
from unittest.mock import MagicMock

from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from app.api.dependencies.database import get_db_session
from tests.conftest import APPLICATION_URL


class TestHealthRouter:
    # ====================== TESTS - HEALTH ====================== #

    def test_liveness(self, api_client: TestClient) -> None:
        response = api_client.get("/livez")

        assert response.url == f"{APPLICATION_URL}/livez"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {"status": "alive"}

    def test_readiness(self, api_client: TestClient) -> None:
        response = api_client.get("/readyz")

        assert response.url == f"{APPLICATION_URL}/readyz"
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {"status": "ready"}

    def test_readiness_database_down(self, app: FastAPI, api_client: TestClient) -> None:
        mock_db_session = MagicMock()
        mock_db_session.execute.side_effect = Exception("Simulated DB timeout")

        def override_get_db_session_failing() -> Generator[MagicMock, None, None]:
            yield mock_db_session

        app.dependency_overrides[get_db_session] = override_get_db_session_failing

        try:
            response = api_client.get("/readyz")

            assert response.url == f"{APPLICATION_URL}/readyz"
            assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
            assert response.headers["Content-Type"] == "application/problem+json"

            assert response.json() == {
                "type": "about:blank",
                "title": "Service Unavailable",
                "status": status.HTTP_503_SERVICE_UNAVAILABLE,
                "detail": "Database connection failed",
                "instance": "/readyz",
            }

        finally:
            app.dependency_overrides.clear()

    # ====================== TESTS - EXCEPTION HANDLER ====================== #

    def test_generic_exception_returns_formatted_500(
        self, app: FastAPI, api_client: TestClient
    ) -> None:
        @app.get("/_test_boom")
        def trigger_internal_error() -> None:
            raise Exception("¡Explotó el servidor de forma inesperada!")

        response = api_client.get("/_test_boom")

        assert response.url == f"{APPLICATION_URL}/_test_boom"
        assert response.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        assert response.headers.get("Content-Type") == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Internal Server Error",
            "status": status.HTTP_500_INTERNAL_SERVER_ERROR,
            "detail": "An unexpected error occurred",
            "instance": "/_test_boom",
        }

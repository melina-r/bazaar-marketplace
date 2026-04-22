from collections.abc import Generator
from unittest.mock import MagicMock

from fastapi import FastAPI, status
from fastapi.testclient import TestClient

from app.api.dependencies.database import get_db_session
from tests.conftest import APPLICATION_URL


class TestApplication:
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

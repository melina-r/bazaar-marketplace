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

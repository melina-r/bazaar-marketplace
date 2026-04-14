from fastapi import status
from fastapi.testclient import TestClient

from tests.test_case import TestCase


class TestProfilesEndpoint(TestCase):
    # ====================== TESTS ====================== #

    def test_get_profile_returns_ok(self, api_client: TestClient) -> None:
        response = api_client.get("/api/v1/profile/")

        assert response.status_code == status.HTTP_200_OK

    def test_get_profile_returns_profile_data(self, api_client: TestClient) -> None:
        response = api_client.get("/api/v1/profile/")

        assert response.json() == {"profile": {"name": "trinidad", "age": "28"}}

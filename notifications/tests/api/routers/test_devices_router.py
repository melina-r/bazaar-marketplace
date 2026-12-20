from fastapi import status
from fastapi.testclient import TestClient


class TestDevicesRouter:
    # ====================== ACCESSING ====================== #

    def _profile_id(self) -> str:
        return "42"

    def _push_token(self) -> str:
        return "ExponentPushToken[aaaa1111]"

    def _another_push_token(self) -> str:
        return "ExponentPushToken[bbbb2222]"

    def _headers(self) -> dict:
        return {"X-Profile-ID": self._profile_id()}

    # ====================== TESTS - REGISTER DEVICE TOKEN ====================== #

    def test_register_device_token_returns_201(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
            headers=self._headers(),
        )

        assert response.status_code == status.HTTP_201_CREATED

    def test_register_device_token_returns_empty_body(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
            headers=self._headers(),
        )

        assert response.content == b""

    def test_register_device_token_missing_profile_id_header_returns_400(
        self, api_client: TestClient
    ) -> None:
        response = api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_device_token_missing_push_token_body_returns_400(
        self, api_client: TestClient
    ) -> None:
        response = api_client.post(
            "/devices",
            json={},
            headers=self._headers(),
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_register_same_token_twice_returns_201_both_times(self, api_client: TestClient) -> None:
        api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
            headers=self._headers(),
        )
        response = api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
            headers=self._headers(),
        )

        assert response.status_code == status.HTTP_201_CREATED

    # ====================== TESTS - UNREGISTER DEVICE TOKEN ====================== #

    def test_unregister_device_token_returns_204(self, api_client: TestClient) -> None:
        api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
            headers=self._headers(),
        )

        response = api_client.delete(
            f"/devices/{self._push_token()}",
            headers=self._headers(),
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT

    def test_unregister_device_token_returns_empty_body(self, api_client: TestClient) -> None:
        api_client.post(
            "/devices",
            json={"pushToken": self._push_token()},
            headers=self._headers(),
        )

        response = api_client.delete(
            f"/devices/{self._push_token()}",
            headers=self._headers(),
        )

        assert response.content == b""

    def test_unregister_nonexistent_token_returns_204(self, api_client: TestClient) -> None:
        response = api_client.delete(
            f"/devices/{self._push_token()}",
            headers=self._headers(),
        )

        assert response.status_code == status.HTTP_204_NO_CONTENT

    def test_unregister_device_token_missing_profile_id_header_returns_400(
        self, api_client: TestClient
    ) -> None:
        response = api_client.delete(f"/devices/{self._push_token()}")

        assert response.status_code == status.HTTP_400_BAD_REQUEST

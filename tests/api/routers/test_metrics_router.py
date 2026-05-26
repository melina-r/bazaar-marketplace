from datetime import datetime, timedelta

import pytest
from fastapi import status
from fastapi.testclient import TestClient

from app.services.models.metrics_interval import MetricsInterval
from app.services.models.user_role import UserRole
from tests.conftest import APPLICATION_URL


@pytest.mark.skip(reason="Profile domain - kept as structural reference (Bazaar Orders service)")
class TestMetricsRouter:
    # ====================== ACCESSING ====================== #

    def _user_id(self) -> str:
        return "v4xpr8hLrLR3W5VUTN2zZ3XXKrF3"

    def _role(self) -> UserRole:
        return UserRole.CUSTOMER

    def _customer_headers(self) -> dict:
        return {
            "X-User-ID": self._user_id(),
            "X-User-Role": self._role(),
        }

    def _another_customer_headers(self) -> dict:
        return {
            "X-User-ID": "jtyj812a1692b3c4d5e6f7g8h9i0",
            "X-User-Role": self._role(),
        }

    def _admin_headers(self) -> dict:
        return {
            "X-User-ID": "admin_user_id",
            "X-User-Role": UserRole.ADMIN,
        }

    def _customer_headers_without_user_id(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-ID"]
        return headers

    def _customer_headers_without_user_role(self) -> dict:
        headers = self._customer_headers()
        del headers["X-User-Role"]
        return headers

    # ====================== TESTS - METRICS ====================== #

    def test_non_admin_get_user_metrics(self, api_client: TestClient) -> None:
        start_date = datetime.now()
        end_date = datetime.now()
        interval = MetricsInterval.DAILY

        start_date_str = start_date.isoformat()
        end_date_str = end_date.isoformat()

        response = api_client.get(
            f"/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval}",
            headers=self._customer_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval}"  # noqa: E501
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Forbidden",
            "status": status.HTTP_403_FORBIDDEN,
            "detail": "You do not have permission to access this resource",
            "instance": "/metrics/users",
        }

    def test_admin_get_user_metrics_without_required_query_params(
        self, api_client: TestClient
    ) -> None:
        response = api_client.get(
            "/metrics/users",
            headers=self._admin_headers(),
        )

        assert response.url == f"{APPLICATION_URL}/metrics/users"
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "query -> startDate: Field required; query -> endDate: Field required; query -> interval: Field required",  # noqa: E501
            "instance": "/metrics/users",
        }

    def test_admin_get_user_metrics_with_invalid_interval(self, api_client: TestClient) -> None:
        start_date = datetime.now()
        end_date = datetime.now()

        start_date_str = start_date.isoformat()
        end_date_str = end_date.isoformat()

        response = api_client.get(
            f"/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval=invalid_interval",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval=invalid_interval"  # noqa: E501
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": response.json()["detail"],
            "instance": "/metrics/users",
        }

    def test_admin_get_user_metrics_with_invalid_date_format(self, api_client: TestClient) -> None:
        start_date = "invalid_date"
        end_date = "invalid_date"
        interval = MetricsInterval.DAILY

        response = api_client.get(
            f"/metrics/users?startDate={start_date}&endDate={end_date}&interval={interval.value}",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/metrics/users?startDate={start_date}&endDate={end_date}&interval={interval}"  # noqa: E501
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "query -> startDate: Input should be a valid datetime or date, invalid character in year; query -> endDate: Input should be a valid datetime or date, invalid character in year",  # noqa: E501
            "instance": "/metrics/users",
        }

    def test_admin_get_user_metrics_with_end_date_before_start_date(
        self, api_client: TestClient
    ) -> None:
        start_date = datetime.now()
        end_date = datetime.now().replace(year=start_date.year - 1)
        interval = MetricsInterval.DAILY

        start_date_str = start_date.isoformat()
        end_date_str = end_date.isoformat()

        response = api_client.get(
            f"/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval.value}",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval}"  # noqa: E501
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.headers["Content-Type"] == "application/problem+json"

        assert response.json() == {
            "type": "about:blank",
            "title": "Bad Request",
            "status": status.HTTP_400_BAD_REQUEST,
            "detail": "End date must be greater than or equal to start date",
            "instance": "/metrics/users",
        }

    def test_admin_get_user_metrics_with_no_user_profiles(self, api_client: TestClient) -> None:
        start_date = datetime.now()
        end_date = datetime.now()
        interval = MetricsInterval.DAILY

        start_date_str = start_date.isoformat()
        end_date_str = end_date.isoformat()

        response = api_client.get(
            f"/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval.value}",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval}"  # noqa: E501
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "total_users_overall": 0,
            "total_users_by_interval": {},
        }

    def test_admin_get_user_metrics_with_user_profiles(self, api_client: TestClient) -> None:
        create_user_profile_request = {
            "username": "jperez",
            "email": "jperez@mail.com",
            "firstName": "Juan",
            "lastName": "Perez",
            "imageUri": "http://example.com/image.jpg",
            "dni": "41234567",
            "location": "Buenos Aires",
        }

        response = api_client.post(
            "/user-profiles",
            json=create_user_profile_request,
            headers=self._customer_headers(),
        )

        today = datetime.now()
        start_date = today - timedelta(days=1)
        end_date = today + timedelta(days=1)
        interval = MetricsInterval.DAILY

        start_date_str = start_date.isoformat()
        end_date_str = end_date.isoformat()

        response = api_client.get(
            f"/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval.value}",
            headers=self._admin_headers(),
        )

        assert (
            response.url
            == f"{APPLICATION_URL}/metrics/users?startDate={start_date_str}&endDate={end_date_str}&interval={interval}"  # noqa: E501
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.headers["Content-Type"] == "application/json"

        assert response.json() == {
            "total_users_overall": 1,
            "total_users_by_interval": {
                f"{today.date().isoformat()}": 1,
            },
        }

import httpx

from app.clients.auth_headers import authorize
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.services.models.user import User


class PaymentsClient:
    def __init__(
        self,
        base_url: str,
        timeout_seconds: float,
        id_token_provider: GoogleIdTokenProvider,
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds
        self._id_token_provider = id_token_provider

    def create_checkout_session(
        self,
        order_id: int,
        amount: float,
        success_url: str,
        cancel_url: str,
        user: User,
    ) -> str:
        url = f"{self._base_url}/payments/checkout-session"
        body = {
            "orderId": str(order_id),
            "amount": amount,
            "description": f"Bazaar order #{order_id}",
            "successUrl": success_url,
            "cancelUrl": cancel_url,
        }
        try:
            response = httpx.post(
                url, json=body, headers=self._buyer_headers(user), timeout=self._timeout_seconds
            )
        except httpx.RequestError as exc:
            raise ServiceUnavailableError(f"Could not reach payments service: {exc}") from exc

        if response.is_error:
            raise ServiceUnavailableError(
                f"Payments service returned status {response.status_code}"
            )

        return str(response.json()["paymentUrl"])

    def _buyer_headers(self, user: User) -> dict[str, str]:
        return authorize(
            self._id_token_provider,
            self._base_url,
            {
                "X-User-ID": user.user_id(),
                "X-User-Profile-ID": user.profile_id(),
                "X-User-Role": str(user.role()),
            },
            "payments service",
        )

import httpx

from app.clients.models.cart_item import CartItem
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.services.models.user import User


class CartClient:
    def __init__(self, base_url: str, timeout_seconds: float) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds

    def get_cart(self, user: User) -> list[CartItem]:
        url = f"{self._base_url}/carts/me"
        try:
            response = httpx.get(
                url, headers=self._buyer_headers(user), timeout=self._timeout_seconds
            )
        except httpx.RequestError as exc:
            raise ServiceUnavailableError(f"Could not reach cart service: {exc}") from exc

        if response.is_error:
            raise ServiceUnavailableError(f"Cart service returned status {response.status_code}")

        return [
            CartItem(
                product_id=item["productId"],
                seller_id=item["sellerId"],
                title=item["title"],
                quantity=item["quantity"],
                unit_price=item["unitPrice"],
            )
            for item in response.json()["data"]
        ]

    def clear_cart_for_buyer(self, buyer_id: str) -> None:
        url = f"{self._base_url}/carts/me"
        try:
            response = httpx.delete(
                url,
                headers={"X-User-Profile-ID": buyer_id},
                timeout=self._timeout_seconds,
            )
        except httpx.RequestError as exc:
            raise ServiceUnavailableError(f"Could not reach cart service: {exc}") from exc

        if response.is_error:
            raise ServiceUnavailableError(f"Cart service returned status {response.status_code}")

    def _buyer_headers(self, user: User) -> dict[str, str]:
        return {
            "X-User-ID": user.user_id(),
            "X-User-Profile-ID": user.profile_id(),
            "X-User-Role": str(user.role()),
        }

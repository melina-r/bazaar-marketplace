from http import HTTPStatus

import httpx

from app.clients.models.stock_lock_item import StockLockItem
from app.exceptions.conflict_error import ConflictError
from app.exceptions.service_unavailable_error import ServiceUnavailableError


class ProductsStockClient:
    def __init__(self, base_url: str, timeout_seconds: float) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout_seconds = timeout_seconds

    def lock_stock_for_order(self, order_id: int, items: list[StockLockItem]) -> None:
        url = f"{self._base_url}/internal/products/stock-locks"
        body = {
            "orderId": order_id,
            "items": [
                {"productId": item.product_id(), "quantity": item.quantity()}
                for item in items
            ],
        }
        try:
            response = httpx.post(url, json=body, timeout=self._timeout_seconds)
        except httpx.RequestError as exc:
            raise ServiceUnavailableError(f"Could not reach products service: {exc}") from exc

        if response.status_code == HTTPStatus.CONFLICT:
            try:
                detail = response.json().get("detail", "Insufficient stock")
            except Exception:
                detail = "Insufficient stock"
            raise ConflictError(detail)

        if response.is_error:
            raise ServiceUnavailableError(
                f"Products service returned status {response.status_code}"
            )

    def release_stock_for_order(self, order_id: int) -> None:
        url = f"{self._base_url}/internal/products/stock-locks/{order_id}"
        try:
            response = httpx.delete(url, timeout=self._timeout_seconds)
        except httpx.RequestError as exc:
            raise ServiceUnavailableError(f"Could not reach products service: {exc}") from exc

        if response.status_code == HTTPStatus.NOT_FOUND:
            return

        if response.is_error:
            raise ServiceUnavailableError(
                f"Products service returned status {response.status_code}"
            )

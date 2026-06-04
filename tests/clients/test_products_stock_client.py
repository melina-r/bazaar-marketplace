import json

import httpx
import pytest
from pytest_httpx import HTTPXMock

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.models.stock_lock_item import StockLockItem
from app.clients.products_stock_client import ProductsStockClient
from app.exceptions.conflict_error import ConflictError
from app.exceptions.service_unavailable_error import ServiceUnavailableError


class TestProductsStockClient:
    # ====================== SET UP ======================

    _BASE_URL = "http://products-service:8080"
    _LOCK_URL = f"{_BASE_URL}/internal/products/stock-locks"

    def _client(self) -> ProductsStockClient:
        return ProductsStockClient(
            base_url=self._BASE_URL,
            timeout_seconds=5.0,
            id_token_provider=GoogleIdTokenProvider(),
        )

    def _release_url(self, order_id: int) -> str:
        return f"{self._LOCK_URL}/{order_id}"

    def _items(self) -> list[StockLockItem]:
        return [StockLockItem(product_id=7, quantity=2), StockLockItem(product_id=13, quantity=1)]

    # ====================== TESTS - lock_stock_for_order ======================

    def test_lock_stock_for_order_sends_post_with_exact_body(self, httpx_mock: HTTPXMock) -> None:
        httpx_mock.add_response(url=self._LOCK_URL, method="POST", status_code=204)

        self._client().lock_stock_for_order(order_id=42, items=self._items())

        request = httpx_mock.get_requests(url=self._LOCK_URL, method="POST")[0]
        assert str(request.url) == self._LOCK_URL
        body = json.loads(request.content)
        assert body == {
            "orderId": 42,
            "items": [
                {"productId": 7, "quantity": 2},
                {"productId": 13, "quantity": 1},
            ],
        }

    def test_lock_stock_for_order_raises_conflict_with_detail_when_409(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(
            url=self._LOCK_URL,
            method="POST",
            status_code=409,
            json={
                "type": "about:blank",
                "title": "Conflict",
                "status": 409,
                "detail": "Insufficient stock for product 7",
                "instance": "/internal/products/stock-locks",
            },
        )

        with pytest.raises(ConflictError, match="Insufficient stock for product 7"):
            self._client().lock_stock_for_order(order_id=42, items=self._items())

    def test_lock_stock_for_order_raises_service_unavailable_on_500(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._LOCK_URL, method="POST", status_code=500)

        with pytest.raises(ServiceUnavailableError):
            self._client().lock_stock_for_order(order_id=42, items=self._items())

    def test_lock_stock_for_order_raises_service_unavailable_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"), url=self._LOCK_URL, method="POST"
        )

        with pytest.raises(ServiceUnavailableError):
            self._client().lock_stock_for_order(order_id=42, items=self._items())

    # ====================== TESTS - release_stock_for_order ======================

    def test_release_stock_for_order_sends_delete_to_correct_url(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._release_url(42), method="DELETE", status_code=204)

        self._client().release_stock_for_order(order_id=42)

        requests = httpx_mock.get_requests(url=self._release_url(42), method="DELETE")
        assert len(requests) == 1
        assert str(requests[0].url) == self._release_url(42)

    def test_release_stock_for_order_is_noop_when_lock_not_found(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._release_url(99), method="DELETE", status_code=404)

        self._client().release_stock_for_order(order_id=99)  # must not raise

    def test_release_stock_for_order_raises_service_unavailable_on_500(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_response(url=self._release_url(42), method="DELETE", status_code=500)

        with pytest.raises(ServiceUnavailableError):
            self._client().release_stock_for_order(order_id=42)

    def test_release_stock_for_order_raises_service_unavailable_on_connection_error(
        self, httpx_mock: HTTPXMock
    ) -> None:
        httpx_mock.add_exception(
            httpx.ConnectError("connection refused"),
            url=self._release_url(42),
            method="DELETE",
        )

        with pytest.raises(ServiceUnavailableError):
            self._client().release_stock_for_order(order_id=42)

from __future__ import annotations

import httpx


class PaymentsAPIResponseBuilder:
    _DEFAULT_PAYMENT_URL = "https://checkout.stripe.com/pay/test"

    def __init__(self, base_url: str) -> None:
        self._base_url = base_url
        self._payment_url: str = self._DEFAULT_PAYMENT_URL
        self._status_code: int = 201

    def configure(self, payment_url: str | None = None, status_code: int = 201) -> None:
        if payment_url is not None:
            self._payment_url = payment_url
        self._status_code = status_code

    def url(self) -> str:
        return f"{self._base_url}/payments/checkout-session"

    def response(self, request: httpx.Request) -> httpx.Response:
        if self._status_code not in (200, 201):
            return httpx.Response(status_code=self._status_code)
        return httpx.Response(
            status_code=self._status_code,
            json={"paymentUrl": self._payment_url},
        )

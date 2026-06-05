import httpx

from app.api.config.environment_configuration import environment_configuration
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.logger.application_logger import application_logger


def notify_payment_callback(order_id: str, result: str) -> None:
    base = environment_configuration.orders_service_base_url
    url = f"{base}/internal/orders/{order_id}/payment-callback"
    payload = {"result": result}

    try:
        response = httpx.post(url, headers=_request_headers(), json=payload, timeout=10)
        response.raise_for_status()
    except httpx.HTTPStatusError as err:
        application_logger.emit_error(
            "Orders callback returned error",
            {"order_id": order_id, "status_code": err.response.status_code},
        )
        raise
    except httpx.RequestError as err:
        application_logger.emit_error(
            "Orders callback request failed",
            {"order_id": order_id, "error": str(err)},
        )
        raise


def _request_headers() -> dict[str, str]:
    headers = {}
    try:
        token = GoogleIdTokenProvider().fetch_token()
    except Exception as exc:
        application_logger.emit_error(f"Could not obtain auth token for products service: {exc}")
    if token is not None:
        headers["Authorization"] = f"Bearer {token}"
    return headers

from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.exceptions.service_unavailable_error import ServiceUnavailableError


def authorize(
    id_token_provider: GoogleIdTokenProvider,
    base_url: str,
    headers: dict[str, str],
    service_name: str,
) -> dict[str, str]:
    try:
        token = id_token_provider.fetch_token(base_url)
    except Exception as exc:
        raise ServiceUnavailableError(
            f"Could not obtain auth token for {service_name}: {exc}"
        ) from exc
    if token is not None:
        headers["Authorization"] = f"Bearer {token}"
    return headers

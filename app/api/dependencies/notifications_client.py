from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.notifications_client import NotificationsClient

_id_token_provider = GoogleIdTokenProvider()


def get_notifications_client() -> NotificationsClient:
    return NotificationsClient(
        base_url=environment_configuration.notifications_service_url,
        timeout_seconds=environment_configuration.notifications_service_timeout_seconds,
        id_token_provider=_id_token_provider,
    )


NotificationsClientDependency = Annotated[NotificationsClient, Depends(get_notifications_client)]

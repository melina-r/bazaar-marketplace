from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.profiles_client import ProfilesClient

_id_token_provider = GoogleIdTokenProvider()


def get_profiles_client() -> ProfilesClient:
    return ProfilesClient(
        base_url=environment_configuration.profiles_service_url,
        timeout_seconds=environment_configuration.profiles_service_timeout_seconds,
        id_token_provider=_id_token_provider,
    )


ProfilesClientDependency = Annotated[ProfilesClient, Depends(get_profiles_client)]

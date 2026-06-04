from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.clients.profiles_client import ProfilesClient


def get_profiles_client() -> ProfilesClient:
    return ProfilesClient(
        base_url=environment_configuration.profiles_service_url,
        timeout_seconds=environment_configuration.profiles_service_timeout_seconds,
    )


ProfilesClientDependency = Annotated[ProfilesClient, Depends(get_profiles_client)]

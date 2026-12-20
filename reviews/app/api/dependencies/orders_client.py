from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.orders_client import HttpOrdersClient
from app.services.protocols.orders_service import OrdersService

_id_token_provider = GoogleIdTokenProvider()


def get_orders_service() -> OrdersService:
    return HttpOrdersClient(
        base_url=environment_configuration.orders_service_url,
        timeout_seconds=environment_configuration.orders_service_timeout_seconds,
        id_token_provider=_id_token_provider,
    )


OrdersServiceDependency = Annotated[OrdersService, Depends(get_orders_service)]

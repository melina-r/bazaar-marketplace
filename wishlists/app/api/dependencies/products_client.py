from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.products_client import HttpProductsClient
from app.services.protocols.products_service import ProductsService

_id_token_provider = GoogleIdTokenProvider()


def get_products_service() -> ProductsService:
    return HttpProductsClient(
        base_url=environment_configuration.products_service_url,
        timeout_seconds=environment_configuration.products_service_timeout_seconds,
        id_token_provider=_id_token_provider,
    )


ProductsServiceDependency = Annotated[ProductsService, Depends(get_products_service)]

from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import DBSessionDependency
from app.clients.cart_client import CartClient
from app.clients.payments_client import PaymentsClient
from app.clients.products_stock_client import ProductsStockClient
from app.services.checkout_service import CheckoutService


def get_checkout_service(db_session: DBSessionDependency) -> CheckoutService:
    return CheckoutService(
        db_session=db_session,
        cart_client=CartClient(
            base_url=environment_configuration.cart_service_url,
            timeout_seconds=environment_configuration.cart_service_timeout_seconds,
        ),
        products_client=ProductsStockClient(
            base_url=environment_configuration.products_service_url,
            timeout_seconds=environment_configuration.products_service_timeout_seconds,
        ),
        payments_client=PaymentsClient(
            base_url=environment_configuration.payments_service_url,
            timeout_seconds=environment_configuration.payments_service_timeout_seconds,
        ),
    )


CheckoutServiceDependency = Annotated[CheckoutService, Depends(get_checkout_service)]

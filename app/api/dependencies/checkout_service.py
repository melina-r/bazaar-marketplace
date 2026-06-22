from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import DBSessionDependency
from app.clients.cart_client import CartClient
from app.clients.google_id_token_provider import GoogleIdTokenProvider
from app.clients.notifications_client import NotificationsClient
from app.clients.payments_client import PaymentsClient
from app.clients.products_client import ProductsClient
from app.services.checkout_service import CheckoutService
from app.services.fulfillment_service import FulfillmentService
from app.services.order_service import OrderService

_id_token_provider = GoogleIdTokenProvider()


def get_checkout_service(db_session: DBSessionDependency) -> CheckoutService:
    return CheckoutService(
        order_service=OrderService(db_session=db_session),
        fulfillment_service=FulfillmentService(
            db_session=db_session,
            notifications_client=NotificationsClient(
                base_url=environment_configuration.notifications_service_url,
                timeout_seconds=environment_configuration.notifications_service_timeout_seconds,
                id_token_provider=_id_token_provider,
            ),
        ),
        cart_client=CartClient(
            base_url=environment_configuration.cart_service_url,
            timeout_seconds=environment_configuration.cart_service_timeout_seconds,
            id_token_provider=_id_token_provider,
        ),
        products_client=ProductsClient(
            base_url=environment_configuration.products_service_url,
            timeout_seconds=environment_configuration.products_service_timeout_seconds,
            id_token_provider=_id_token_provider,
        ),
        payments_client=PaymentsClient(
            base_url=environment_configuration.payments_service_url,
            timeout_seconds=environment_configuration.payments_service_timeout_seconds,
            id_token_provider=_id_token_provider,
        ),
        notifications_client=NotificationsClient(
            base_url=environment_configuration.notifications_service_url,
            timeout_seconds=environment_configuration.notifications_service_timeout_seconds,
            id_token_provider=_id_token_provider,
        ),
        max_pending_orders_per_buyer=environment_configuration.max_pending_orders_per_buyer,
    )


CheckoutServiceDependency = Annotated[CheckoutService, Depends(get_checkout_service)]

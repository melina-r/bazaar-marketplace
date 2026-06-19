from fastapi import APIRouter
from fastapi import status as http_status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.notifications_client import NotificationsClientDependency
from app.api.dependencies.profiles_client import ProfilesClientDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.fulfillment_schemas import (
    FulfillmentDetailResponseSchema,
    ShipFulfillmentRequestSchema,
)
from app.services.fulfillment_service import FulfillmentService

router = APIRouter(prefix="/fulfillments", tags=["fulfillments"])


@router.get(
    "/{fulfillment_id}",
    status_code=http_status.HTTP_200_OK,
    summary="Detalle de un fulfillment (vendedor)",
)
def get_fulfillment(
    db_session: DBSessionDependency,
    user: UserDependency,
    profiles_client: ProfilesClientDependency,
    notifications_client: NotificationsClientDependency,
    fulfillment_id: int,
) -> FulfillmentDetailResponseSchema:
    fulfillment = FulfillmentService(db_session, notifications_client).get_fulfillment(
        fulfillment_id=fulfillment_id,
        seller_id=user.profile_id(),
    )
    user_profile = profiles_client.get_user_profile(user, fulfillment.order().buyer_id())
    return FulfillmentDetailResponseSchema.from_model(fulfillment, user_profile)


@router.put(
    "/{fulfillment_id}/prepare",
    status_code=http_status.HTTP_200_OK,
    summary="Avanza fulfillment a PREPARING (vendedor)",
)
def prepare_fulfillment(
    db_session: DBSessionDependency,
    user: UserDependency,
    profiles_client: ProfilesClientDependency,
    notifications_client: NotificationsClientDependency,
    fulfillment_id: int,
) -> FulfillmentDetailResponseSchema:
    fulfillment = FulfillmentService(db_session, notifications_client).prepare(
        fulfillment_id=fulfillment_id,
        seller=user,
    )
    user_profile = profiles_client.get_user_profile(user, fulfillment.order().buyer_id())
    return FulfillmentDetailResponseSchema.from_model(fulfillment, user_profile)


@router.put(
    "/{fulfillment_id}/ship",
    status_code=http_status.HTTP_200_OK,
    summary="Avanza fulfillment a SHIPPED (vendedor)",
)
def ship_fulfillment(
    db_session: DBSessionDependency,
    user: UserDependency,
    profiles_client: ProfilesClientDependency,
    notifications_client: NotificationsClientDependency,
    fulfillment_id: int,
    body: ShipFulfillmentRequestSchema,
) -> FulfillmentDetailResponseSchema:
    fulfillment = FulfillmentService(db_session, notifications_client).ship(
        fulfillment_id=fulfillment_id,
        seller=user,
        tracking_code=body.tracking_code,
    )
    user_profile = profiles_client.get_user_profile(user, fulfillment.order().buyer_id())
    return FulfillmentDetailResponseSchema.from_model(fulfillment, user_profile)


@router.put(
    "/{fulfillment_id}/confirm-delivery",
    status_code=http_status.HTTP_200_OK,
    summary="Confirma entrega del fulfillment (comprador)",
)
def confirm_delivery(
    db_session: DBSessionDependency,
    user: UserDependency,
    profiles_client: ProfilesClientDependency,
    notifications_client: NotificationsClientDependency,
    fulfillment_id: int,
) -> FulfillmentDetailResponseSchema:
    fulfillment = FulfillmentService(db_session, notifications_client).confirm_delivery(
        fulfillment_id=fulfillment_id,
        buyer=user,
    )
    user_profile = profiles_client.get_user_profile(user, fulfillment.order().buyer_id())
    return FulfillmentDetailResponseSchema.from_model(fulfillment, user_profile)

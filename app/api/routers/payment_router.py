from typing import Any

import stripe
from fastapi import APIRouter, HTTPException, Request, status

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import CustomerDependency
from app.api.schemas.error_response import ErrorResponse
from app.api.schemas.payment_schemas import CheckoutSessionRequest, CheckoutSessionResponse
from app.services.payment_service import PaymentService

router = APIRouter(tags=["Payments"])

_ERROR_RESPONSES: dict[int | str, dict[str, Any]] = {
    status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
    status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
    status.HTTP_409_CONFLICT: {"model": ErrorResponse},
    status.HTTP_500_INTERNAL_SERVER_ERROR: {"model": ErrorResponse},
}

_WEBHOOK_ERROR_RESPONSES: dict[int | str, dict[str, Any]] = {
    status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
    status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
    status.HTTP_500_INTERNAL_SERVER_ERROR: {"model": ErrorResponse},
}


@router.post(
    "/payments/checkout-session",
    status_code=status.HTTP_201_CREATED,
    response_model=CheckoutSessionResponse,
    responses=_ERROR_RESPONSES,
    openapi_extra={"responses": {"422": None}},
)
def create_checkout_session(
    body: CheckoutSessionRequest,
    db: DBSessionDependency,
    user: CustomerDependency,
) -> CheckoutSessionResponse:
    service = PaymentService(db)
    _payment, checkout_url = service.create_checkout_session(
        order_id=body.orderId,
        amount=body.amount,
        success_url=body.successUrl,
        cancel_url=body.cancelUrl,
    )
    return CheckoutSessionResponse(paymentUrl=checkout_url)


@router.post(
    "/payments/events",
    status_code=status.HTTP_200_OK,
    responses=_WEBHOOK_ERROR_RESPONSES,
    openapi_extra={"responses": {"422": None}},
)
async def stripe_events(request: Request, db: DBSessionDependency) -> dict[str, str]:
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    if not sig_header:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing Stripe signature"
        )

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, environment_configuration.stripe_webhook_secret
        )
    except stripe.SignatureVerificationError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid webhook signature"
        ) from err

    PaymentService(db).handle_webhook(event)
    return {"status": "ok"}

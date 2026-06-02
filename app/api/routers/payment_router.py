import stripe
from fastapi import APIRouter, HTTPException, Request, status

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.header import ProfileIdDependency
from app.api.dependencies.user import CustomerRoleDependency
from app.api.schemas.payment_schemas import CheckoutSessionRequest, CheckoutSessionResponse
from app.services.payment_service import PaymentService

router = APIRouter(tags=["Payments"])


@router.post(
    "/payments/checkout-session",
    status_code=status.HTTP_201_CREATED,
    response_model=CheckoutSessionResponse,
)
def create_checkout_session(
    body: CheckoutSessionRequest,
    db: DBSessionDependency,
    profile_id: ProfileIdDependency,
    _: CustomerRoleDependency,
) -> CheckoutSessionResponse:
    service = PaymentService(db)
    _payment, checkout_url = service.create_checkout_session(
        order_id=body.order_id,
        amount=body.amount,
        description=body.description,
        success_url=body.success_url,
        cancel_url=body.cancel_url,
    )
    return CheckoutSessionResponse(payment_url=checkout_url)


@router.post("/payments/events", status_code=status.HTTP_200_OK)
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

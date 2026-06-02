from fastapi import APIRouter
from fastapi import status as http_status

from app.api.dependencies.checkout_service import CheckoutServiceDependency
from app.api.schemas.payment_callback_schemas import PaymentCallbackRequestSchema

router = APIRouter(prefix="/internal", tags=["internal"])


@router.post(
    "/orders/{order_id}/payment-callback",
    status_code=http_status.HTTP_200_OK,
    summary="Callback de resultado de pago (servicio de Pagos)",
)
def handle_payment_callback(
    order_id: int,
    body: PaymentCallbackRequestSchema,
    checkout_service: CheckoutServiceDependency,
) -> dict:
    checkout_service.handle_payment_callback(
        order_id=order_id,
        result=body.result,
        event_id=body.event_id,
    )
    return {}

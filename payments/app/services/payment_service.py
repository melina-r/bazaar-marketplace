import time

import stripe
from sqlalchemy.orm import Session

from app.api.config.environment_configuration import environment_configuration
from app.clients.orders_client import notify_payment_callback
from app.exceptions.conflict_error import ConflictError
from app.repositories.models.payment import Payment
from app.repositories.payment_repository import PaymentRepository
from app.services.models.payment_status import OrderPaymentStatus, PaymentStatus

_CURRENCY = "usd"
_SESSION_TTL_SECONDS = 1800  # 30 minutes (Stripe minimum)

_SUCCEEDED_EVENTS = {"checkout.session.completed", "checkout.session.async_payment_succeeded"}
_FAILED_EVENTS = {"checkout.session.async_payment_failed", "checkout.session.expired"}


class PaymentService:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, db_session: Session) -> None:
        self._payment_repository = PaymentRepository(db_session)
        self._stripe = stripe.StripeClient(api_key=environment_configuration.stripe_secret_key)

    # ====================== MANAGING ====================== #

    def create_checkout_session(
        self,
        order_id: str,
        amount: float,
        success_url: str,
        cancel_url: str,
    ) -> tuple[Payment, str]:
        if self._payment_repository.exists_succeeded(order_id):
            raise ConflictError("Order already has a completed payment")

        existing_pending = self._payment_repository.find_pending_by_order_id(order_id)
        if existing_pending:
            return existing_pending, existing_pending.checkout_url

        amount_in_cents = int(amount * 100)

        # TODO: accept profile_id, call profile service to get user email, and pass
        # it as customer_email in the session params so Stripe pre-fills the checkout form.
        # TODO: to support saved payment methods, look up or create a Stripe Customer for the
        # profile_id (store the cus_... ID in a customers table keyed by profile_id), then pass
        # customer=stripe_customer_id and
        # saved_payment_method_options={"payment_method_save": "enabled"} to show the "save my
        # card" checkbox on the Stripe Checkout page. No card data is stored in this app.
        session = self._stripe.checkout.sessions.create(
            params={
                "mode": "payment",
                "line_items": [
                    {
                        "price_data": {
                            "currency": _CURRENCY,
                            "unit_amount": amount_in_cents,
                            "product_data": {"name": "Payment"},
                        },
                        "quantity": 1,
                    }
                ],
                "success_url": f"{success_url}?orderId={order_id}",
                "cancel_url": f"{cancel_url}?orderId={order_id}",
                "client_reference_id": order_id,
                "expires_at": int(time.time()) + _SESSION_TTL_SECONDS,
            },
        )

        payment = Payment(
            order_id=order_id,
            amount=amount_in_cents,
            currency=_CURRENCY,
            status=PaymentStatus.PENDING,
            stripe_session_id=session.id,
            checkout_url=session.url,
        )
        saved = self._payment_repository.create(payment)
        return saved, session.url  # type: ignore[return-value]

    def handle_webhook(self, event: stripe.Event) -> None:
        event_type = event["type"]
        session_data = event["data"]["object"]

        if event_type in _SUCCEEDED_EVENTS:
            if (
                event_type == "checkout.session.completed"
                and session_data["payment_status"] != "paid"
            ):
                return
            new_status = PaymentStatus.SUCCEEDED
        elif event_type in _FAILED_EVENTS:
            new_status = PaymentStatus.FAILED
        else:
            return

        session_id: str = session_data["id"]
        order_id: str = session_data["client_reference_id"]

        payment = self._payment_repository.find_by_stripe_data(session_id, order_id)
        if payment:
            self._payment_repository.update_status(payment, new_status)
            order_status = (
                OrderPaymentStatus.CONFIRMED
                if new_status == PaymentStatus.SUCCEEDED
                else OrderPaymentStatus.REJECTED
            )
            notify_payment_callback(
                order_id=order_id,
                result=order_status,
            )

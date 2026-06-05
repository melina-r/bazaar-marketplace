from collections.abc import Generator
from typing import Any
from unittest.mock import MagicMock, patch

import pytest
from fastapi import status
from fastapi.testclient import TestClient
from httpx import Response
from sqlalchemy.orm import Session

from app.repositories.models.payment import Payment
from app.services.models.payment_status import OrderPaymentStatus, PaymentStatus

_CHECKOUT_REQUEST: dict[str, Any] = {
    "orderId": "order-001",
    "amount": 2500,
    "successUrl": "https://example.com/success",
    "cancelUrl": "https://example.com/cancel",
}

_GATEWAY_HEADERS = {
    "X-User-ID": "user-123",
    "X-User-Profile-ID": "profile-abc",
    "X-User-Role": "customer",
}


def _seed_payment(
    db: Session,
    *,
    order_id: str,
    payment_status: PaymentStatus,
    stripe_session_id: str = "cs_existing_001",
    checkout_url: str = "https://checkout.stripe.com/existing",
) -> Payment:
    payment = Payment(
        order_id=order_id,
        amount=2500,
        currency="usd",
        status=payment_status,
        stripe_session_id=stripe_session_id,
        checkout_url=checkout_url,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


@pytest.fixture
def stripe_client() -> Generator[MagicMock, None, None]:
    with patch("app.services.payment_service.stripe.StripeClient") as mock_cls:
        session = MagicMock()
        session.id = "cs_new_001"
        session.url = "https://checkout.stripe.com/pay/cs_new_001"
        mock_cls.return_value.checkout.sessions.create.return_value = session
        yield mock_cls


class TestCheckoutSessionIdempotency:
    def test_missing_profile_header_returns_400(
        self, api_client: TestClient, stripe_client: MagicMock
    ) -> None:
        response = api_client.post(
            "/payments/checkout-session",
            json=_CHECKOUT_REQUEST,
            headers={"X-User-Role": "customer"},
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_missing_role_header_returns_400(
        self, api_client: TestClient, stripe_client: MagicMock
    ) -> None:
        response = api_client.post(
            "/payments/checkout-session",
            json=_CHECKOUT_REQUEST,
            headers={"X-User-Profile-ID": "profile-abc"},
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_non_customer_role_returns_403(
        self, api_client: TestClient, stripe_client: MagicMock
    ) -> None:
        response = api_client.post(
            "/payments/checkout-session",
            json=_CHECKOUT_REQUEST,
            headers={
                "X-User-ID": "user-123",
                "X-User-Profile-ID": "profile-abc",
                "X-User-Role": "admin",
            },
        )

        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_new_order_creates_stripe_session_and_pending_payment(
        self, api_client: TestClient, db_session: Session, stripe_client: MagicMock
    ) -> None:
        response = api_client.post(
            "/payments/checkout-session", json=_CHECKOUT_REQUEST, headers=_GATEWAY_HEADERS
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert response.json()["paymentUrl"] == "https://checkout.stripe.com/pay/cs_new_001"
        stripe_client.return_value.checkout.sessions.create.assert_called_once()

        payment = db_session.query(Payment).filter_by(order_id=_CHECKOUT_REQUEST["orderId"]).one()
        assert payment.status == PaymentStatus.PENDING
        assert payment.stripe_session_id == "cs_new_001"

    def test_second_request_with_pending_payment_returns_same_url_without_calling_stripe(
        self, api_client: TestClient, db_session: Session, stripe_client: MagicMock
    ) -> None:
        existing = _seed_payment(
            db_session,
            order_id=_CHECKOUT_REQUEST["orderId"],
            payment_status=PaymentStatus.PENDING,
            checkout_url="https://checkout.stripe.com/existing-url",
        )

        response = api_client.post(
            "/payments/checkout-session", json=_CHECKOUT_REQUEST, headers=_GATEWAY_HEADERS
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert response.json()["paymentUrl"] == existing.checkout_url
        stripe_client.return_value.checkout.sessions.create.assert_not_called()

        count = db_session.query(Payment).filter_by(order_id=_CHECKOUT_REQUEST["orderId"]).count()
        assert count == 1

    def test_order_with_succeeded_payment_returns_409(
        self, api_client: TestClient, db_session: Session, stripe_client: MagicMock
    ) -> None:
        _seed_payment(
            db_session,
            order_id=_CHECKOUT_REQUEST["orderId"],
            payment_status=PaymentStatus.SUCCEEDED,
        )

        response = api_client.post(
            "/payments/checkout-session", json=_CHECKOUT_REQUEST, headers=_GATEWAY_HEADERS
        )

        assert response.status_code == status.HTTP_409_CONFLICT
        stripe_client.return_value.checkout.sessions.create.assert_not_called()

    def test_order_with_failed_payment_creates_new_session(
        self, api_client: TestClient, db_session: Session, stripe_client: MagicMock
    ) -> None:
        _seed_payment(
            db_session,
            order_id=_CHECKOUT_REQUEST["orderId"],
            payment_status=PaymentStatus.FAILED,
            stripe_session_id="cs_old_failed",
            checkout_url="https://checkout.stripe.com/old",
        )

        response = api_client.post(
            "/payments/checkout-session", json=_CHECKOUT_REQUEST, headers=_GATEWAY_HEADERS
        )

        assert response.status_code == status.HTTP_201_CREATED
        assert response.json()["paymentUrl"] == "https://checkout.stripe.com/pay/cs_new_001"
        stripe_client.return_value.checkout.sessions.create.assert_called_once()

        payments = db_session.query(Payment).filter_by(order_id=_CHECKOUT_REQUEST["orderId"]).all()
        assert len(payments) == 2
        pending = next(p for p in payments if p.status == PaymentStatus.PENDING)
        assert pending.stripe_session_id == "cs_new_001"


class TestWebhookIdempotency:
    def _post_webhook(self, api_client: TestClient, event: dict) -> tuple[Response, MagicMock]:
        with (
            patch(
                "app.api.routers.payment_router.stripe.Webhook.construct_event",
                return_value=event,
            ),
            patch("app.services.payment_service.notify_payment_callback") as mock_notify,
        ):
            response = api_client.post(
                "/payments/events",
                content=b"raw-payload",
                headers={"stripe-signature": "t=1,v1=abc"},
            )
        return response, mock_notify

    def test_checkout_completed_with_paid_status_marks_payment_as_succeeded(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-002",
            payment_status=PaymentStatus.PENDING,
            stripe_session_id="cs_wh_001",
        )

        response, mock_notify = self._post_webhook(
            api_client,
            {
                "id": "evt_001",
                "type": "checkout.session.completed",
                "data": {
                    "object": {
                        "id": "cs_wh_001",
                        "payment_status": "paid",
                        "client_reference_id": "order-002",
                    }
                },
            },
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.SUCCEEDED
        mock_notify.assert_called_once_with(
            order_id="order-002",
            result=OrderPaymentStatus.CONFIRMED,
        )

    def test_checkout_completed_with_unpaid_status_is_ignored(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-002b",
            payment_status=PaymentStatus.PENDING,
            stripe_session_id="cs_wh_001b",
        )

        response, _ = self._post_webhook(
            api_client,
            {
                "type": "checkout.session.completed",
                "data": {"object": {"id": "cs_wh_001b", "payment_status": "unpaid"}},
            },
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.PENDING

    def test_async_payment_succeeded_marks_payment_as_succeeded(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-002c",
            payment_status=PaymentStatus.PENDING,
            stripe_session_id="cs_wh_001c",
        )

        response, _ = self._post_webhook(
            api_client,
            {
                "id": "evt_async_001",
                "type": "checkout.session.async_payment_succeeded",
                "data": {"object": {"id": "cs_wh_001c", "client_reference_id": "order-002c"}},
            },
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.SUCCEEDED

    def test_async_payment_failed_marks_payment_as_failed(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-002d",
            payment_status=PaymentStatus.PENDING,
            stripe_session_id="cs_wh_001d",
        )

        response, _ = self._post_webhook(
            api_client,
            {
                "id": "evt_async_002",
                "type": "checkout.session.async_payment_failed",
                "data": {"object": {"id": "cs_wh_001d", "client_reference_id": "order-002d"}},
            },
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.FAILED

    def test_checkout_expired_marks_payment_as_failed(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-003",
            payment_status=PaymentStatus.PENDING,
            stripe_session_id="cs_wh_002",
        )

        response, mock_notify = self._post_webhook(
            api_client,
            {
                "id": "evt_002",
                "type": "checkout.session.expired",
                "data": {"object": {"id": "cs_wh_002", "client_reference_id": "order-003"}},
            },
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.FAILED
        mock_notify.assert_called_once_with(
            order_id="order-003",
            result=OrderPaymentStatus.REJECTED,
        )

    def test_duplicate_completed_webhook_is_idempotent(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-004",
            payment_status=PaymentStatus.SUCCEEDED,
            stripe_session_id="cs_wh_003",
        )

        response, mock_notify = self._post_webhook(
            api_client,
            {
                "id": "evt_003",
                "type": "checkout.session.completed",
                "data": {
                    "object": {
                        "id": "cs_wh_003",
                        "payment_status": "paid",
                        "client_reference_id": "order-004",
                    }
                },
            },
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.SUCCEEDED
        mock_notify.assert_called_once_with(
            order_id="order-004",
            result=OrderPaymentStatus.CONFIRMED,
        )

    def test_unrecognized_event_type_is_ignored(
        self, api_client: TestClient, db_session: Session
    ) -> None:
        payment = _seed_payment(
            db_session,
            order_id="order-005",
            payment_status=PaymentStatus.PENDING,
            stripe_session_id="cs_wh_004",
        )

        response, mock_notify = self._post_webhook(
            api_client,
            {"type": "payment_intent.created", "data": {"object": {"id": "cs_wh_004"}}},
        )

        assert response.status_code == status.HTTP_200_OK
        db_session.refresh(payment)
        assert payment.status == PaymentStatus.PENDING
        mock_notify.assert_not_called()

    def test_missing_signature_header_returns_401(self, api_client: TestClient) -> None:
        response = api_client.post("/payments/events", content=b"raw-payload")

        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_invalid_signature_returns_400(self, api_client: TestClient) -> None:
        response = api_client.post(
            "/payments/events",
            content=b"raw-payload",
            headers={"stripe-signature": "bad-sig"},
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST

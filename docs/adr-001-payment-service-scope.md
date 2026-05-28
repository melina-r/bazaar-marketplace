# ADR-001: Scope and Design of the Payment Service

## Status

Accepted

## Date

2026-05-20

## Context

The Bazaar platform is built as a set of microservices. The user stories for the _Checkout y Órdenes_ epic require handling payments, order lifecycle, and stock management. A decision was needed on how to split these responsibilities across services.

The payment-related user stories require:
- Initiating a charge via an external payment gateway (Stripe in test mode)
- Preventing double charges on retries (idempotency)
- Triggering refunds when an order is cancelled after payment
- Handling async confirmation from Stripe via webhooks

## Decision

### 1. The payments service handles only payment processing

Order creation, order state transitions, stock validation, and checkout orchestration belong to a separate orders/checkout service. The payments service is a **payment gateway abstraction layer** with a single concern: money movement.

This means:

- The payments service does **not** know about order status (confirmed, shipped, etc.)
- The orders service calls the payments service to charge, query, and refund
- The payments service communicates results back synchronously (response) and asynchronously (webhook forwarding or polling)

### 2. API surface of the payments service

| Method | Path | Caller | Purpose |
|--------|------|--------|---------|
| `POST` | `/payments` | Orders service | Create a Stripe PaymentIntent and store the payment record |
| `GET` | `/payments/{id}` | Orders service | Get current payment status |
| `POST` | `/payments/{id}/refund` | Orders service | Trigger a Stripe refund |
| `POST` | `/webhooks/stripe` | Stripe | Receive async events and update local payment record |

### 3. Payment model fields

The `payments` table stores:

| Field | Purpose |
|-------|---------|
| `id` | Internal payment ID |
| `order_id` | Reference to the order in the orders service |
| `buyer_id` | User initiating the payment (from `X-User-ID` header) |
| `seller_id` | Merchant receiving the payment |
| `amount` | Charge amount |
| `currency` | ISO 4217 currency code |
| `status` | Current payment status (see below) |
| `stripe_payment_intent_id` | Stripe's intent ID, used for refunds and status queries |
| `idempotency_key` | Sent by the orders service (e.g. the order ID) to prevent duplicate charges |
| `description` | Human-readable description stored in Stripe |
| `created_at` / `updated_at` | Audit timestamps |

### 4. Payment statuses

```
pending → succeeded
        ↘ failed
succeeded → refund_in_progress → refunded
```

These map to Stripe PaymentIntent statuses but are stored locally to avoid coupling to Stripe's vocabulary.

### 5. Idempotency strategy

The orders service must send an `idempotency_key` (the order ID) on every `POST /payments` request. If a payment record already exists for that key, the service returns the existing record without calling Stripe again. This guarantees no double charges on network retries (CA5 of the checkout epic).

Stripe's own idempotency key header (`Idempotency-Key`) is also forwarded on every PaymentIntent creation call, providing a second layer of protection at the gateway level.

### 6. Stripe integration mode

Stripe is integrated in **test mode** using test API keys. The `STRIPE_SECRET_KEY` environment variable selects the mode (keys starting with `sk_test_` use test mode automatically). No real charges are made.

Webhooks are received at `POST /webhooks/stripe` and verified using the `STRIPE_WEBHOOK_SECRET` env variable to prevent spoofed events.

## Consequences

**Positive:**
- Clear separation of concerns: the payments service can be replaced or swapped (e.g. swap Stripe for another gateway) without touching the orders service.
- Idempotency is enforced at the service boundary, making retry logic in the orders service safe.
- Stripe webhook verification protects against spoofed events.

**Negative:**
- The orders service must poll or listen for payment confirmation rather than getting it inline (unless Stripe confirms synchronously in test mode, which it does for card payments via `confirm=True`).
- Two sources of truth for payment status (local DB + Stripe dashboard) must be kept in sync via webhooks.

## Alternatives considered

### Embed payment logic in the orders service

Rejected. Mixing payment processing with order lifecycle makes both harder to test, harder to swap the gateway, and couples Stripe's API to the orders domain model.

### Use Stripe Checkout Session instead of PaymentIntents

Rejected. Checkout Sessions redirect the user to a Stripe-hosted page, removing control from our backend. PaymentIntents keep the full flow in our API and are required for the idempotency strategy above.

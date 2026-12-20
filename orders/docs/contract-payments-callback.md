# Contrato de integración — Payment Callback (servicio de Órdenes)

**Solicitado por:** equipo Órdenes  
**Fecha:** 2026-05-31  
**Contexto:** Historia 11 — Checkout, confirmación/rechazo de pago vía Stripe webhook

---

## Contexto

Cuando Órdenes crea una sesión de pago (`POST /payments/checkout-session`), el comprador es redirigido a Stripe. Una vez que el pago se resuelve (confirmado o rechazado), Stripe dispara un webhook al servicio de Pagos (`POST /payments/events`).

**El servicio de Pagos debe notificar a Órdenes** del resultado. Sin esta notificación, la orden queda indefinidamente en estado `PENDING` y el stock permanece bloqueado.

---

## Lo que el servicio de Pagos debe hacer

Dentro de `PaymentService.handle_webhook(event)`, tras procesar el evento de Stripe, llamar al endpoint de callback de Órdenes:

```
POST /internal/orders/{order_id}/payment-callback
```

donde `order_id` es el valor numérico del `orderId` que recibieron al crear la sesión de pago.

---

## Endpoint de callback

### POST /internal/orders/{order_id}/payment-callback

**La llamada no pasa por el Gateway.** Es service-to-service directo. La restricción de acceso vive en la capa de red/IAM (Cloud Run). No se requiere token de autenticación.

#### Request

```
POST /internal/orders/42/payment-callback
Content-Type: application/json
```

Body (camelCase):

```json
{
  "eventId": "evt_1ABC...",
  "result": "CONFIRMED"
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `eventId` | `str` | ID del evento Stripe (ej. `evt_1ABC...`). Viene de `event.id` en el webhook de Stripe. Usado por Órdenes para deduplicar callbacks. |
| `result` | `"CONFIRMED"` \| `"REJECTED"` | Resultado del pago. |

#### Response

| Status | Situación |
|--------|-----------|
| `200 OK` | Callback procesado correctamente |
| `404 Not Found` | No existe una orden con ese `order_id` |
| `409 Conflict` | La orden ya fue procesada con anterioridad (deduplicación por `eventId`) |

En caso de `404` o `409`, **no reintentar**. Son respuestas definitivas.

#### Idempotencia

Órdenes deduplica por `eventId`. Si Stripe reenvía el mismo evento (comportamiento normal de Stripe), el segundo callback devuelve `200` sin efecto secundario. El servicio de Pagos puede reintentar con seguridad ante errores de red.

---

## Mapeo de eventos Stripe → result

| Evento Stripe | `result` a enviar |
|---|---|
| `checkout.session.completed` | `"CONFIRMED"` |
| `checkout.session.expired` | `"REJECTED"` |
| `payment_intent.payment_failed` | `"REJECTED"` |

Si un evento no aplica ninguno de los dos resultados, no llamar al callback (no hay acción requerida de parte de Órdenes).

---

## Qué hace Órdenes con el callback

- **CONFIRMED**: avanza la orden a `CONFIRMED`, crea un fulfillment por vendedor, vacía el carrito del comprador.
- **REJECTED**: avanza la orden a `REJECTED`, libera el stock reservado en Productos.

---

## Checklist para el equipo de Pagos

- [ ] En `PaymentService.handle_webhook(event)`: extraer `order_id` del objeto de Stripe y llamar a `POST /internal/orders/{order_id}/payment-callback` con el resultado correcto
- [ ] Manejar `404` y `409` de Órdenes como respuestas definitivas (no reintentar)
- [ ] Manejar errores de red con reintentos (el callback es idempotente por `eventId`)

---

## Notas

- Este contrato es un borrador; el equipo de Órdenes puede ajustar el shape antes de que implementen el handler.
- Si cambian el path o el body del callback, avisar al equipo de Órdenes.

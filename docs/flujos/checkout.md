# Flujo de checkout

El checkout es el flujo más complejo del sistema en términos de consistencia distribuida: toca Carrito, Productos, Órdenes, Pagos y Stripe, y tiene que sostener idempotencia ante reintentos y exclusión mutua sobre el último item de stock disponible (ver [retrospectiva.md](../retrospectiva.md#consistencia-distribuida)).

Esta página reemplaza los diagramas estáticos que existían en `diagrams/` (`checkout.png` y `checkout-completo.png`) por su versión en código ([Mermaid](https://mermaid.js.org/)), versionable y diffable como el resto del repo.

## Versión completa (navegación + checkout + pago)

Incluye la fase de armado del carrito antes de iniciar el checkout.

```mermaid
sequenceDiagram
    actor Comprador as Comprador (App)
    participant Gateway as API Gateway
    participant Carts
    participant Products
    participant Orders
    participant Payments
    participant Stripe

    rect rgb(255, 249, 219)
    note over Comprador, Stripe: Fase 0 — Navegación y armado del carrito
    Comprador->>Gateway: GET /api/products (ver catálogo)
    Gateway->>Products: proxy GET /products
    Products-->>Gateway: lista de productos
    Gateway-->>Comprador: catálogo

    Comprador->>Gateway: POST /api/carts/items (agregar al carrito)
    Gateway->>Carts: proxy POST /carts/items
    Carts->>Products: valida producto (existe / precio)
    Products-->>Carts: datos del producto
    Carts->>Carts: upsert CartItem (user_profile_id, product_id, quantity)
    Carts-->>Gateway: carrito actualizado
    Gateway-->>Comprador: carrito actualizado

    Comprador->>Gateway: GET /api/carts/me (revisar carrito)
    Gateway->>Carts: proxy GET /carts/me
    Carts->>Products: enriquece items (título, unit_price)
    Products-->>Carts: datos de productos
    Carts-->>Gateway: carrito con totales
    Gateway-->>Comprador: carrito con totales
    end

    rect rgb(255, 249, 219)
    note over Comprador, Stripe: Fase 1 — Inicio del checkout
    Comprador->>Gateway: POST /api/orders/checkout (shippingAddress)
    Gateway->>Orders: proxy POST /orders/checkout
    Orders->>Carts: GET /carts/me (interno)
    Carts-->>Orders: items del carrito
    Orders->>Orders: crea Order PENDING + OrderItems
    Orders->>Products: POST /internal/products/stock-lock

    alt Stock insuficiente
        Products-->>Orders: 409 Conflict
        Orders->>Orders: reject_order
        Orders-->>Gateway: error (sin stock)
        Gateway-->>Comprador: error (sin stock)
    else Stock OK
        Products-->>Orders: stock bloqueado (StockLock)
        Orders->>Payments: POST /payments/checkout-session
        Payments->>Stripe: stripe.checkout.sessions.create
        Stripe-->>Payments: session (id, url)
        Payments->>Payments: guarda Payment PENDING (id)
        Payments-->>Orders: checkout_url
        Orders-->>Gateway: order_id + payment_link
        Gateway-->>Comprador: order_id + payment_link
    end
    end

    rect rgb(255, 249, 219)
    note over Comprador, Stripe: Fase 2 — Pago en Stripe
    Comprador->>Stripe: abre payment_link y completa el pago
    Stripe->>Gateway: webhook POST /api/payments/events
    Gateway->>Gateway: StripeSignatureMiddleware (valida IP de Stripe)
    Gateway->>Payments: proxy POST /payments/events
    Payments->>Payments: verifica firma y actualiza Payment

    alt Pago exitoso (checkout.session.completed)
        Payments->>Orders: POST /internal/orders/{id}/confirm
        Orders->>Orders: confirm_order (CONFIRMED) + crea Fulfillments por vendedor
        Orders->>Carts: DELETE /internal/carts/{buyer}
        note right of Orders: clear cart — aún no implementado
    else Pago fallido / expirado
        Payments->>Orders: POST /internal/orders/{id}/reject
        Orders->>Orders: reject_order
        Orders->>Products: DELETE /internal/products/stock-locks/{id} (libera stock)
    end
    end
```

## Versión enfocada (solo checkout + pago)

Mismo contenido que la versión completa, sin la fase de armado de carrito — útil para discutir puntualmente la saga de checkout y sus ramas de error.

```mermaid
sequenceDiagram
    actor Comprador as Comprador (App)
    participant Gateway as API Gateway
    participant Carts
    participant Products
    participant Orders
    participant Payments
    participant Stripe

    rect rgb(255, 249, 219)
    note over Comprador, Stripe: Fase 1 — Inicio del checkout
    Comprador->>Gateway: POST /api/orders/checkout (shippingAddress)
    Gateway->>Orders: proxy POST /orders/checkout
    Orders->>Carts: GET /carts/me (interno)
    Carts-->>Orders: items del carrito
    Orders->>Orders: crea Order PENDING + OrderItems
    Orders->>Products: POST /internal/products/stock-lock

    alt Stock insuficiente
        Products-->>Orders: 409 Conflict
        Orders->>Orders: reject_order
        Orders-->>Gateway: error (sin stock)
        Gateway-->>Comprador: error (sin stock)
    else Stock OK
        Products-->>Orders: stock bloqueado (StockLock)
        Orders->>Payments: POST /payments/checkout-session
        Payments->>Stripe: stripe.checkout.sessions.create
        Stripe-->>Payments: session (id, url)
        Payments->>Payments: guarda Payment PENDING (id)
        Payments-->>Orders: checkout_url
        Orders-->>Gateway: order_id + payment_link
        Gateway-->>Comprador: order_id + payment_link
    end
    end

    rect rgb(255, 249, 219)
    note over Comprador, Stripe: Fase 2 — Pago en Stripe
    Comprador->>Stripe: abre payment_link y completa el pago
    Stripe->>Gateway: webhook POST /api/payments/events
    Gateway->>Gateway: StripeSignatureMiddleware (valida IP de Stripe)
    Gateway->>Payments: proxy POST /payments/events
    Payments->>Payments: verifica firma y actualiza Payment

    alt Pago exitoso (checkout.session.completed)
        Payments->>Orders: POST /internal/orders/{id}/confirm
        Orders->>Orders: confirm_order (CONFIRMED) + crea Fulfillments por vendedor
        Orders->>Carts: DELETE /internal/carts/{buyer}
        note right of Orders: clear cart — aún no implementado
    else Pago fallido / expirado
        Payments->>Orders: POST /internal/orders/{id}/reject
        Orders->>Orders: reject_order
        Orders->>Products: DELETE /internal/products/stock-locks/{id} (libera stock)
    end
    end
```

> Nota: "clear cart — aún no implementado" refleja una nota del diagrama original del equipo (`checkout.png`/`checkout-completo.png`) marcando ese paso como pendiente al momento en que se dibujó. Confirmar contra el código de `bazaar-orders` si ya se resolvió antes de tomar esto como verdad vigente.

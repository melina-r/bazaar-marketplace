# Solicitud de cambio — Campo `sellerId` en Cart (servicio de Carrito)

**Solicitado por:** equipo Órdenes  
**Fecha:** 2026-05-31  
**Contexto:** Historia 11 — Checkout, creación de fulfillments por vendedor

---

## El problema

El servicio de Órdenes lee el carrito del comprador (`GET /carts/me`) para construir los ítems de la orden y generar un fulfillment por vendedor.

El schema actual de `CartItemResponseSchema` no incluye `sellerId`. Sin ese campo, Órdenes no puede agrupar los ítems por vendedor al momento del checkout.

---

## Cambio solicitado

Agregar `sellerId: str` a `CartItemResponseSchema`, expuesto en los endpoints:

- `GET /carts/me`
- `DELETE /carts/me`

El campo ya existe en el modelo de datos de Productos (`ProductResponseSchema.sellerId`), por lo que el equipo de Carrito debería tenerlo disponible al momento de construir la vista del ítem.

---

## Shape esperado (con el cambio)

```json
{
  "data": [
    {
      "id": "...",
      "userProfileId": "...",
      "productId": 7,
      "sellerId": "abc123",
      "quantity": 2,
      "title": "Zapatillas running",
      "unitPrice": 15000.0,
      "lineTotal": 30000.0,
      "imageUris": ["https://..."],
      "stock": 10,
      "status": "active",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "total": 30000.0
}
```

---

## Impacto en Órdenes

Hasta que este cambio esté disponible, `CartClient` en el servicio de Órdenes reserva el campo `seller_id` en su modelo interno (`CartItem`) pero no puede usarlo en producción. La creación de fulfillments por vendedor queda bloqueada en integración real.

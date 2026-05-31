# Contrato de integración — Stock Locks (servicio de Productos)

**Solicitado por:** equipo Órdenes  
**Fecha:** 2026-05-31  
**Contexto:** Historia 11 — Checkout (saga de pago, CP-2.2)

---

## Por qué estos endpoints

El checkout de Órdenes es una saga distribuida (ADR-003). Al iniciar el checkout, Órdenes necesita:

1. **Reservar (lock)** el stock de todos los productos del carrito antes de crear la sesión de pago — para garantizar disponibilidad mientras el usuario completa el pago.
2. **Liberar (release)** ese stock si el pago es rechazado o si la saga falla por otro motivo.

Sin estos dos endpoints, Órdenes no puede garantizar consistencia de stock entre la creación de la sesión de pago y la confirmación del pago.

---

## Endpoints requeridos

### POST /internal/products/stock-locks — Reservar stock

Reserva stock para todos los ítems de una orden. Lo llama el servicio de Órdenes al inicio del checkout.

**La llamada no pasa por el Gateway.** Es service-to-service directo. La restricción de acceso vive en la capa de red/IAM (Cloud Run). No se requiere `UserDependency` — la trazabilidad pasa por el `orderId`, que permite reconstruir el comprador y el contexto desde el servicio de Órdenes.

#### Request

```
POST /internal/products/stock-locks
Content-Type: application/json
```

Body (camelCase, igual que el resto del servicio):

```json
{
  "orderId": 42,
  "items": [
    { "productId": 7, "quantity": 2 },
    { "productId": 13, "quantity": 1 }
  ]
}
```

Tipos: `orderId` → `int`, `productId` → `int`, `quantity` → `int` ≥ 1.

#### Responses

| Status | Situación | Body |
|--------|-----------|------|
| `204 No Content` | Stock reservado exitosamente | sin body |
| `409 Conflict` | Stock insuficiente en uno o más productos | problem+json (ver abajo) |
| `422 Unprocessable Entity` | Body inválido (FastAPI default) | — |

Body del 409:

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Insufficient stock for product 7",
  "instance": "/internal/products/stock-locks"
}
```

#### Idempotencia — requerida

Si llega un segundo request con el mismo `orderId`, debe ser un **no-op**: devolver `204` sin error y sin volver a decrementar stock. Órdenes puede reintentar la llamada ante una falla de red.

---

### DELETE /internal/products/stock-locks/{orderId} — Liberar stock

Libera el stock reservado para una orden. Lo llama el servicio de Órdenes cuando el pago es rechazado.

**También es service-to-service.** No requiere `UserDependency` — misma razón que el endpoint de lock.

#### Request

```
DELETE /internal/products/stock-locks/{orderId}
```

Sin body. `orderId` es `int`.

#### Responses

| Status | Situación | Body |
|--------|-----------|------|
| `204 No Content` | Stock liberado exitosamente | sin body |
| `404 Not Found` | No existe lock para ese `orderId` | problem+json |

El servicio de Órdenes trata el `404` como **no-op** (no falla). Devolver `404` es correcto y esperado cuando el lock ya fue liberado o nunca existió.

---

## Modelo de datos sugerido

El equipo de Productos decide la implementación, pero a modo de referencia:

**Opción A — tabla auxiliar de locks**

```sql
CREATE TABLE stock_locks (
    order_id     INTEGER PRIMARY KEY,
    created_at   TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE stock_lock_items (
    order_id    INTEGER NOT NULL REFERENCES stock_locks(order_id) ON DELETE CASCADE,
    product_id  INTEGER NOT NULL REFERENCES products(id),
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id, product_id)
);
```

Al hacer lock: decrementar `stock` en la tabla `products` + insertar en `stock_locks`/`stock_lock_items`.  
Al hacer release: restaurar `stock` en `products` + eliminar de `stock_locks` (cascade elimina items).

**Opción B — solo decremento de stock, sin tabla auxiliar**

Si el equipo prefiere no mantener un registro de locks, puede decrementar directamente al hacer lock y restaurar con el mismo delta al hacer release. En ese caso el endpoint de release necesita recibir los ítems en el body también (o consultarlos de algún lado). La Opción A es más limpia.

---

## Checklist para el equipo de Productos

- [ ] `POST /internal/products/stock-locks` — implementar con idempotencia por `orderId`
- [ ] `DELETE /internal/products/stock-locks/{orderId}` — implementar con 404-como-noop
- [ ] Validar que el decremento de stock es atómico (transacción) para todos los ítems del request
- [ ] Si algún ítem falla por stock insuficiente, hacer rollback de todos los decrementos del mismo request (all-or-nothing)

---

## Notas adicionales

- Este contrato es un borrador; el equipo de Productos puede proponer cambios antes de implementar.
- Si cambian paths o shapes, avisar al equipo de Órdenes para actualizar `ProductsStockClient`.
- El campo `seller_id` no aplica a estos endpoints (Productos ya sabe qué seller tiene cada producto).

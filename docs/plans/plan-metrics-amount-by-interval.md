---
estado: cerrado
plan: metrics-amount-by-interval
nombre: Monto transaccionado por período en /metrics/orders
fecha_inicio: 2026-06-21
fecha_cierre: 2026-06-21
commits: [4a3a99b]
---

# Plan — Monto transaccionado por período en /metrics/orders

## Progreso

- [x] CP.1 — `amount_transacted_by_interval` en el modelo, repo y schema (reemplaza `total_amount_transacted`)

## Contexto

El enunciado (Historia 21, CA 3) pide "ver el monto total transaccionado **por período**". Hoy `GET /metrics/orders` devuelve `totalAmountTransacted` como un único Decimal agregado para todo el rango, sin desglose — mientras que la cantidad de órdenes sí tiene su desglose (`ordersByInterval`, un dict por período). El FRONT termina teniendo que reconstruir la evolución del monto a mano, cuando el backend ya tiene los datos para dárselo armado.

**Decisión**: reemplazar `total_amount_transacted` por `amount_transacted_by_interval` (dict `{periodo: monto}`, espejo de `orders_by_interval` pero sumando montos en vez de contar órdenes). Es un cambio de contrato, no aditivo — **hay que avisarle al FRONT** que `totalAmountTransacted` deja de existir en la respuesta (si lo están consumiendo hoy, se rompe sin aviso).

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `OrderMetricsResult` | Existe, tiene `total_amount_transacted: Decimal` a reemplazar por `amount_transacted_by_interval: dict[str, Decimal]` | `app/services/models/order_metrics_result.py` |
| `OrderRepository.get_order_metrics` | Ya itera las filas una vez calculando `orders_by_interval` — se agrega la acumulación de monto en el mismo loop, mismo `_interval_key_for` ya existente | `app/repositories/order_repository.py:104-131,172-181` |
| `OrderMetricsResponseSchema` | Reemplazar el campo `total_amount_transacted` por `amount_transacted_by_interval` | `app/api/schemas/metrics_schemas.py` |
| Tests existentes a reescribir | `test_get_order_metrics_includes_total_amount_transacted`, `test_get_order_metrics_amount_excludes_orders_outside_date_range` (ambos en `tests/services/test_order_service.py`) — hoy assertan sobre el campo escalar que se elimina | `tests/services/test_order_service.py:313-332` |
| Router / endpoint | Sin cambios de firma — `GET /metrics/orders`, mismos query params (`startDate`, `endDate`, `interval`) | `app/api/routers/metrics_router.py:21-40` |

## Checkpoints

---

### CP.1 — `amount_transacted_by_interval` en el modelo, repo y schema

**Estado:** completed

**Idea / Por qué**

Único CP — el cambio es chico y toca una sola cadena vertical (modelo de resultado → repo → schema), no amerita dividir por capa.

**Tests a escribir (TDD)**

_Capa Service_ (`tests/services/test_order_service.py`)
- Nuevo helper `_today_interval_key() -> str` (`datetime.now().strftime("%Y-%m-%d")`) — evita repetir el formato del período en cada test.
- Reemplazar `test_get_order_metrics_includes_total_amount_transacted` por `test_get_order_metrics_includes_amount_transacted_by_interval`: crear 2 órdenes con montos distintos (`$75.50` + `$124.50`, ambas se crean con `datetime.now()` así que caen en el mismo día), verificar `metrics.amount_transacted_by_interval() == {self._today_interval_key(): Decimal("200.00")}` — assertion exacta, no solo la suma.
- Reemplazar `test_get_order_metrics_amount_excludes_orders_outside_date_range`: verificar `metrics.amount_transacted_by_interval() == {}` para una orden fuera del rango.

**Implementación**

- `app/services/models/order_metrics_result.py` — quitar `total_amount_transacted: Decimal` del constructor/accessor, agregar `amount_transacted_by_interval: dict[str, Decimal]`.
- `app/repositories/order_repository.py:get_order_metrics` — agregar `amount_transacted_by_interval: dict[str, Decimal] = {}` y, en el loop existente:
  ```python
  amount_transacted_by_interval[interval_key] = (
      amount_transacted_by_interval.get(interval_key, Decimal("0")) + Decimal(str(total_amount))
  )
  ```
  Pasar el dict al constructor de `OrderMetricsResult` en vez de `total_amount_transacted`.
- `app/api/schemas/metrics_schemas.py` — `OrderMetricsResponseSchema`: quitar `total_amount_transacted`, agregar `amount_transacted_by_interval: dict[str, Decimal]` y actualizar `from_model`.
- `make docs` al final (cambia el contrato del endpoint).

**Mensaje del commit (propuesta)**

```
feat(orders): break down transacted amount by interval in metrics

- replace totalAmountTransacted with amountTransactedByInterval
- BREAKING: front needs to sum the dict if it still needs the grand total
```

---

## Definition of Done

- `make test` verde, cobertura ≥ 70%.
- `make docs` corrido, `openapi.json` refleja el nuevo campo.
- Avisar al equipo de FRONT del cambio de contrato (campo removido).

## Verificación

- `make test-only ARGS="tests/services/test_order_service.py tests/api/routers/test_metrics_router.py"`.

---
estado: cerrado
plan: TTL
nombre: TTL job — cancelación automática de órdenes PENDING
fecha_inicio: 2026-06-04
fecha_cierre: 2026-06-05
commits: []
---

# Plan TTL — TTL job: cancelación automática de órdenes PENDING

## Progreso

- [x] CP-TTL.1 — `Order.advance_to_cancelled()` (dominio)
- [x] CP-TTL.2 — `OrderRepository.list_expired_pending_for_ttl()` + delegates en OrderService
- [x] CP-TTL.3 — `OrderExpiryService`
- [x] CP-TTL.4 — Config env vars + loop asyncio + advisory lock en lifespan

## Contexto

Por ADR-002, el checkout hace un decremento duro de stock en Productos antes de que el pago esté
confirmado. Si el comprador abandona la sesión de Stripe sin pagar, la orden queda en `PENDING` con
stock bloqueado indefinidamente. Sin un mecanismo activo que limpie esas órdenes, otros compradores
no pueden adquirir el mismo producto — situación visible y crítica en demo.

El diseño está cerrado en ADR-004: un loop asyncio corriendo dentro del propio proceso de FastAPI,
arrancado desde el `lifespan`. La función de purga es pura (testeable sin el scheduler). Con N
réplicas se usa `pg_try_advisory_lock` para que solo una instancia procese por tick.

## Objetivo

Implementar el loop asyncio + `OrderExpiryService` que cancela automáticamente las órdenes en
`PENDING` cuyo `created_at` supera el umbral configurable (`TTL_PENDING_SECONDS`, default 15 min),
llama a `release_stock_for_order` en Productos por cada una, y registra la transición con
`actor_type=system_ttl_job`. Con advisory lock de Postgres para operación correcta en multi-replica.

## Historias del enunciado cubiertas

Este plan no cubre historias nuevas del enunciado. Elimina el riesgo de stock colgado que afectaría
a cualquier historia que dependa del flujo de checkout (H11) y al criterio de robustez del sistema
distribuido.

## Hallazgos previos a planear

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `OrderActorType.SYSTEM_TTL_JOB` | ya existe | `app/services/models/order_actor_type.py` |
| `OrderStatus.CANCELLED` | ya existe | `app/services/models/order_status.py` |
| `ProductsClient.release_stock_for_order(order_id)` | ya existe | `app/clients/products_client.py:40` |
| `api_lifespan.py` (estructura con startup/shutdown) | existe, sin loop asyncio | `app/api/config/api_lifespan.py` |
| `EnvironmentConfiguration` (patrón de env vars) | existe, referencia | `app/api/config/environment_configuration.py` |
| `Order.advance_to_cancelled()` | **falta** | `app/repositories/models/order.py` |
| `OrderRepository.list_expired_pending_for_ttl()` | **falta** | `app/repositories/order_repository.py` |
| `OrderExpiryService` | **falta** | nuevo `app/services/order_expiry_service.py` |
| Estados intermedios saga (INITIATED, STOCK_LOCK_PENDING…) | **no implementados** — la saga crea órdenes directamente en PENDING | — |
| Tests de transiciones de `Order` | existe, appendeable | `tests/repositories/models/test_order_transitions.py` |
| Tests de `OrderRepository` | existe, appendeable | `tests/repositories/test_order_repository.py` |
| Response builder de Productos (para mocks) | existe | `tests/test_resources/response_builders/products_api.py` |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| Estados a cancelar | Solo `PENDING` — los estados intermedios de saga no están implementados en código |
| Arquitectura de la lógica de purga | `OrderExpiryService` coordina `OrderService` (que accede al repo) + `ProductsClient` — mismo patrón que `CheckoutService`. El repo no se accede directamente desde el servicio de expiración |
| Advisory lock | Sí, implementar con `pg_try_advisory_lock` — correcto para multi-replica |
| Configuración de umbrales | Env vars en `EnvironmentConfiguration`: `TTL_PENDING_SECONDS` (default 900 = 15 min) y `PURGE_INTERVAL_SECONDS` (default 60) |
| Error handling cuando release falla | Release primero, cancelar después. Si release falla: loggear + dejar la orden en PENDING para que el próximo tick del loop la reintente automáticamente. Retry gratis sin cambios en la máquina de estados. |
| Threshold como parámetro | `expire_pending_orders_before(threshold: datetime)` recibe el umbral como argumento para facilitar tests (sin mockear `datetime.now()`) |

## Checkpoints

---

### CP-TTL.1 — Modelo: `Order.advance_to_cancelled()`

**Estado:** completed

**Idea / Por qué**

La máquina de estados del dominio no tiene la transición `PENDING → CANCELLED`. Es la base sobre
la que se apoya todo lo demás. Al separarlo en su propio commit podemos verificar el dominio antes
de construir la capa de repositorio.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Model — appendear a `tests/repositories/models/test_order_transitions.py`_

- `test_advance_to_cancelled_from_pending_changes_status` — transición válida: status pasa a
  `CANCELLED`.
- `test_advance_to_cancelled_from_pending_appends_history_with_ttl_job_actor` — registra en
  `status_history` con `from_status=PENDING`, `to_status=CANCELLED`,
  `actor_type=OrderActorType.SYSTEM_TTL_JOB`, `actor_id=None`.
- `test_advance_to_cancelled_from_confirmed_raises_conflict` — `ConflictError` con mensaje
  `"Cannot advance to CANCELLED from CONFIRMED"`.
- `test_advance_to_cancelled_from_rejected_raises_conflict` — `ConflictError` con mensaje
  `"Cannot advance to CANCELLED from REJECTED"`.

**Implementación**

- Modificar: `app/repositories/models/order.py` — agregar `advance_to_cancelled()` en la sección
  `MANAGING`, análogo a `advance_to_rejected()`. Actor type: `OrderActorType.SYSTEM_TTL_JOB`,
  actor_id: `None` (no hay profile_id para un job del sistema).

```python
def advance_to_cancelled(self) -> None:
    if self.status() != OrderStatus.PENDING:
        raise ConflictError(f"Cannot advance to CANCELLED from {self.status().value}")
    self._append_history(OrderStatus.CANCELLED, OrderActorType.SYSTEM_TTL_JOB)
    self._status = OrderStatus.CANCELLED
    self._updated_at = datetime.now()
```

**Mensaje del commit (propuesta)**

```
feat(orders): add advance_to_cancelled transition to Order model
```

---

### CP-TTL.2 — Repositorio + delegates: `list_expired_pending_for_ttl()`

**Estado:** completed

**Idea / Por qué**

Query que encuentra las órdenes elegibles para cancelación. Al separarlo del servicio de expiración
se puede verificar la query en aislamiento y asegurarse que filtra correctamente por status y
threshold de fecha antes de construir la lógica de orquestación.

También se agregan los dos métodos delegate en `OrderService` (`list_expired_pending_orders` y
`cancel_expired_order`) que el `OrderExpiryService` va a necesitar en CP-TTL.3. No tienen tests
propios — quedan cubiertos por los tests del expiry service.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Repository — appendear a `tests/repositories/test_order_repository.py`_

- `test_list_expired_pending_returns_pending_orders_before_threshold` — con 2 órdenes PENDING
  creadas, pasar `threshold = datetime.now() + timedelta(seconds=1)`: devuelve ambas.
- `test_list_expired_pending_excludes_pending_orders_after_threshold` — con 1 orden PENDING,
  pasar `threshold = datetime.now() - timedelta(minutes=15)`: devuelve lista vacía (la orden es
  más reciente que el umbral).
- `test_list_expired_pending_excludes_non_pending_orders` — con 1 orden CONFIRMED y 1 PENDING
  (ambas viejas respecto al threshold), solo devuelve la PENDING.
- `test_list_expired_pending_returns_empty_when_no_matches` — sin órdenes: devuelve `[]`.

**Implementación**

- Modificar: `app/repositories/order_repository.py` — agregar método en sección pública:

```python
def list_expired_pending_for_ttl(self, before: datetime) -> list[Order]:
    return (
        self._db.query(Order)
        .filter(
            Order._status == OrderStatus.PENDING,
            Order._created_at < before,
        )
        .all()
    )
```

- Modificar: `app/services/order_service.py` — agregar en sección `MANAGING` dos delegates:

```python
def list_expired_pending_orders(self, before: datetime) -> list[Order]:
    return self._order_repo.list_expired_pending_for_ttl(before)

def cancel_expired_order(self, order_id: int) -> None:
    order = self._order_repo.get_by_id(order_id)
    order.advance_to_cancelled()
    self._order_repo.save(order)
```

**Mensaje del commit (propuesta)**

```
feat(orders): add list_expired_pending_for_ttl query and order service delegates
```

---

### CP-TTL.3 — Servicio: `OrderExpiryService`

**Estado:** completed

**Idea / Por qué**

El núcleo de la funcionalidad: orquesta la lista de órdenes expiradas → cancelación en DB → release
de stock en Productos. Al ser una función "pura" (recibe el threshold como parámetro) es
directamente testeable con DB real y mocks HTTP, sin necesidad de levantar el scheduler.

**Tests a escribir (TDD: primero estos, después la implementación)**

_Capa Service — nuevo archivo `tests/services/test_order_expiry_service.py`_

Setup: `setup` autouse con `self._db_session`, `self._order_service = OrderService(db_session)`,
`self._expiry_service = OrderExpiryService(self._order_service, products_client)` donde
`products_client` apunta a `http://products-service` (interceptado por pytest_httpx). Helper
`_pending_order(buyer_id="buyer-001")` que crea y persiste una orden PENDING vía
`self._order_service.create_pending_order(...)`.

- `test_expire_pending_orders_returns_zero_when_none_match` — sin órdenes (o threshold en el
  pasado): retorna `0`.
- `test_expire_pending_orders_cancels_each_expired_order` — 2 órdenes PENDING, threshold en el
  futuro: ambas quedan en `CANCELLED` (verificar con `self._order_service.get_order_by_id()`).
- `test_expire_pending_orders_returns_count_of_expired_orders` — 2 órdenes PENDING, threshold en
  el futuro: retorna `2`.
- `test_expire_pending_orders_calls_release_for_each_order` — 2 órdenes PENDING; registrar mocks
  explícitos de `DELETE /internal/products/stock-locks/{id}` para cada una; verificar que ambas
  son consumidas (pytest_httpx falla si el mock no se consume).
- `test_release_failure_leaves_order_pending_for_retry` — 1 orden; release devuelve 503
  (ServiceUnavailableError); la orden permanece en `PENDING` — el próximo tick del loop la
  reintentará automáticamente.

_Nota de mock_: usar `httpx_mock.add_response(method="DELETE", url=..., status_code=204)` por
orden. La URL del release es `DELETE {PRODUCTS_URL}/internal/products/stock-locks/{order_id}`. Ver
`ProductsAPIResponseBuilder` en `tests/test_resources/response_builders/products_api.py`
para la URL base.

**Implementación**

- Crear: `app/services/order_expiry_service.py`

```python
from datetime import datetime

from app.clients.products_client import ProductsClient
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.logger.application_logger import application_logger
from app.services.order_service import OrderService


class OrderExpiryService:
    # ====================== INITIALIZE ====================== #

    def __init__(self, order_service: OrderService, products_client: ProductsClient) -> None:
        self._order_service = order_service
        self._products_client = products_client

    # ====================== MANAGING ====================== #

    def expire_pending_orders_before(self, threshold: datetime) -> int:
        expired = self._order_service.list_expired_pending_orders(threshold)
        count = 0
        for order in expired:
            try:
                self._products_client.release_stock_for_order(order.id())
            except ServiceUnavailableError:
                application_logger.emit_error(
                    f"TTL: failed to release stock for order {order.id()}, will retry next tick"
                )
                continue
            self._order_service.cancel_expired_order(order.id())
            count += 1
        return count
```

**Mensaje del commit (propuesta)**

```
feat(orders): add OrderExpiryService to cancel expired pending orders
```

---

### CP-TTL.4 — Config + Lifespan: asyncio loop con advisory lock

**Estado:** completed

**Idea / Por qué**

Conecta la lógica de expiración al ciclo de vida del proceso FastAPI. El loop duerme
`PURGE_INTERVAL_SECONDS`, adquiere el advisory lock de Postgres (para que solo una réplica procese
por tick), llama al servicio de expiración y libera el lock. Al shutdown, la tarea se cancela
limpiamente.

No hay tests de unidad del loop asyncio en sí — el comportamiento de la purga está cubierto en
CP-TTL.3. Este CP es puro wiring.

**Tests a escribir**

Ninguno para el loop (el scheduler asyncio en sí no se testea). El smoke test es levantar el
servicio (`make run-dev`) y verificar en los logs que el loop arranca y logga correctamente.

**Implementación**

1. Modificar `app/api/config/environment_configuration.py` — agregar dos campos al final de la
   sección de env vars:

```python
ttl_pending_seconds: int = Field(alias="TTL_PENDING_SECONDS", default=900)   # 15 min
purge_interval_seconds: int = Field(alias="PURGE_INTERVAL_SECONDS", default=60)
```

2. Modificar `app/api/config/api_lifespan.py` — agregar el loop y la constante del lock:

```python
import asyncio
import contextlib
from datetime import datetime, timedelta

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.dependencies.database import engine
from app.clients.products_client import ProductsClient
from app.services.order_expiry_service import OrderExpiryService
from app.services.order_service import OrderService

_ORDER_TTL_ADVISORY_LOCK_ID = 1_001_001  # stable arbitrary integer, único para este job


async def _purge_loop(products_client: ProductsClient) -> None:
    while True:
        try:
            await asyncio.sleep(environment_configuration.purge_interval_seconds)
            with Session(engine) as session:
                locked = session.execute(
                    text("SELECT pg_try_advisory_lock(:id)"),
                    {"id": _ORDER_TTL_ADVISORY_LOCK_ID},
                ).scalar()
                if locked:
                    try:
                        threshold = datetime.now() - timedelta(
                            seconds=environment_configuration.ttl_pending_seconds
                        )
                        count = OrderExpiryService(
                            OrderService(session), products_client
                        ).expire_pending_orders_before(threshold)
                        application_logger.emit_info(f"TTL purge: {count} orders expired")
                    finally:
                        session.execute(
                            text("SELECT pg_advisory_unlock(:id)"),
                            {"id": _ORDER_TTL_ADVISORY_LOCK_ID},
                        )
        except asyncio.CancelledError:
            break
        except Exception:
            application_logger.emit_error("TTL purge_loop iteration failed")
```

En `api_lifespan`:

```python
@asynccontextmanager
async def api_lifespan(app: FastAPI) -> AsyncGenerator:
    try:
        application_logger.emit_info(f"Starting up {app.title}...")
        await _on_startup()

        products_client = ProductsClient(
            base_url=environment_configuration.products_service_url,
            timeout_seconds=environment_configuration.products_service_timeout_seconds,
        )
        ttl_task = asyncio.create_task(_purge_loop(products_client))

        application_logger.emit_info(f"Starting up {app.title}... [DONE]")
        application_logger.emit_info(
            f"{app.title} listening at http://localhost:{environment_configuration.port}/"
        )
        yield
    except Exception as exception:
        application_logger.emit_critical(f"Failed during startup: {str(exception)}")
        raise exception
    finally:
        ttl_task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await ttl_task
        application_logger.emit_info(f"Shutting down {app.title}...")
        await _on_shutdown()
        application_logger.emit_info(f"Shutting down {app.title}... [DONE]")
```

**Mensaje del commit (propuesta)**

```
feat(orders): wire TTL purge loop with advisory lock into FastAPI lifespan
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ 70%.
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- `make run-dev` arranca y los logs muestran el loop iniciando cada 60 s.
- `docs/orders_roadmap.md` actualizado con el plan TTL como completado.
- Todos los CPs marcados `[x]` en la sección Progreso.

## Fuera de alcance del plan

- Tests de integración del loop asyncio en sí (startup/shutdown del scheduler).
- Retry automático para releases de stock fallidos (stock puede quedar bloqueado si el release falla — aceptable en este alcance).
- Métricas Prometheus del job (mencionadas en ADR-004 como futuras).
- Pre-PENDING states (INITIATED, STOCK_LOCK_PENDING, etc.) — no están implementados en el código.
- Cancelación manual de órdenes (Historia optativa 35).

## Resumen de commits

_Se completa conforme avanza la ejecución._

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| TTL.1 | feat | `feat(orders): add advance_to_cancelled transition to Order model` | — |
| TTL.2 | feat | `feat(orders): add list_expired_pending_for_ttl query and order service delegates` | — |
| TTL.3 | feat | `feat(orders): add OrderExpiryService to cancel expired pending orders` | — |
| TTL.4 | feat | `feat(orders): wire TTL purge loop with advisory lock into FastAPI lifespan` | — |

## Notas de ejecución

_Espacio para anotaciones que aparecen durante la ejecución._

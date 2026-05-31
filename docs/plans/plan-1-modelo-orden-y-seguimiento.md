---
estado: cerrado
plan: 1
nombre: Modelo de Ordenes y Seguimiento
fecha_inicio: 2026-05-27
fecha_cierre: 2026-05-31
commits:
  - "feat(orders): add domain models and initial migration"
  - "fix(orders): complete model cleanup — IntPK, OrderItem→Order, drop unused fields"
  - "feat(orders): add OrderRepository with list_by_buyer and get_by_id"
  - "feat(orders): historia 13 - listado y detalle de mis ordenes"
  - "feat(orders): historia 12 - estado y seguimiento de fulfillment"
  - "test(orders): cover remaining CA gaps for historias 12 y 13"
  - "docs(orders): close plan 1 - modelo y estado/seguimiento"
---

# Plan 1 — Modelo de Órdenes y Seguimiento

## Progreso

- [x] CP-1.1 — Modelos SQLAlchemy rich-object + migración inicial + enums
- [x] CP-1.1b — Limpieza: alinear modelos con decisiones cerradas (IntPK, OrderItem→Order, drop unused fields)
- [x] CP-1.2 — Repositorios + tests de modelo
- [x] CP-1.3 — Listado y detalle del comprador (`GET /orders/me`, `GET /orders/{id}`)
- [x] CP-1.4 — Endpoints de fulfillment + endpoint de historial
- [x] CP-1.5 — Revisión cruzada con el enunciado y ajustes
- [x] CP-1.6 — Cierre del plan: coverage + docs + lecciones aprendidas

## Contexto

Plan 0 dejó el scaffolding del servicio en pie (auth, healthchecks, logger, Alembic, CI), pero todavía no hay **nada de dominio Órdenes**. El plan 1 introduce la persistencia del modelo (`Order`, `Fulfillment`, `OrderItem` + dos tablas de historia) y los endpoints de **lectura** y **avance manual de estado** que no dependen del flujo completo de checkout.

Lo hacemos antes del Plan 2 (checkout) porque:
- El modelo de datos + máquinas de estado son insumo de la saga del checkout. Definirlos primero permite que el Plan 2 se concentre en la orquestación y la integración con Productos/Pagos/Carrito sin re-pensar el dominio.
- Las historias 12 y 13 son verificables con órdenes creadas a mano por una **factory de tests** — no requieren checkout real. Esto desacopla la entrega del modelo (riesgo bajo) de la entrega del checkout (riesgo alto).

## Objetivo

Persistir el modelo de Órdenes y exponer los 6 endpoints de lectura/avance manual que cubren las historias 12 y 13 del enunciado, dejando el servicio listo para que Plan 2 sume `POST /orders/checkout` y el callback de Pagos.

## Historias del enunciado cubiertas

| # | Historia | CA cubiertos |
|---|---|---|
| 12 | Estado y seguimiento de orden | CA 1 (ver estado actual + historial de transiciones con timestamps + items vía `GET /orders/{id}` + `GET /orders/{id}/history`). CA 2 (persistencia: el estado leído es el real en DB). Adicional del párrafo introductorio: estados `cancelada`, `reembolso en proceso` y `reembolso procesado` "contemplados en el modelo de datos" (en el enum, sin transiciones hacia ellos). |
| 13 | Historial de compras | CA 1 (listado ordenado por fecha desc con estado/total/fecha). CA 2 (detalle: items, cantidades, precios, estado actual, historial). CA 3 (filtro por estado). |

## Hallazgos previos a planear

> Resultado de la exploración Phase 1. Lo que ya existe vs lo que hay que crear.

| Entregable | Estado | Archivo / referencia |
|---|---|---|
| `Base` de SQLAlchemy + type aliases (`Str`, `LargeStr`, `IntPK`, `AutoDateTime`, `BigInt`) | Ya existe | [app/repositories/models/base_model.py](../../app/repositories/models/base_model.py) |
| Patrón **rich-object** de modelos (atributos privados `_x`, accessors `x()`, constructor con validaciones, métodos de dominio que mutan + agregan history) | Existe, lo imitamos para todos los modelos del dominio Órdenes | [app/repositories/models/product.py](../../app/repositories/models/product.py), [app/repositories/models/product_status_history_record.py](../../app/repositories/models/product_status_history_record.py) |
| `UserDependency` con `X-User-Profile-ID` | Ya existe (Plan 0) | [app/api/dependencies/user.py](../../app/api/dependencies/user.py) |
| `ErrorResponse` + exception handlers (`DomainError`, `NotFoundError`, `ConflictError`, `PermissionsError`) mapean los status que necesitamos (400/403/404/409) | Ya existen | [app/api/middlewares/exception_handlers.py](../../app/api/middlewares/exception_handlers.py), [app/api/schemas/error_response.py](../../app/api/schemas/error_response.py), [app/exceptions/](../../app/exceptions/) |
| `DBSessionDependency` y override en conftest | Ya existe | [app/api/dependencies/database.py](../../app/api/dependencies/database.py), [tests/conftest.py](../../tests/conftest.py) |
| Patrón Router → Service → Repository | Ya existe en Profiles, lo imitamos | [app/api/routers/user_profile_router.py](../../app/api/routers/user_profile_router.py), [app/services/user_profile_service.py](../../app/services/user_profile_service.py), [app/repositories/user_profile_repository.py](../../app/repositories/user_profile_repository.py) |
| Patrón schemas Pydantic con `alias_generator=to_camel` | Ya existe | [app/api/schemas/user_profile_schemas.py](../../app/api/schemas/user_profile_schemas.py) |
| Migración Alembic | `alembic/versions/` vacío. Comando `make db-migration m="..."` | [alembic/env.py](../../alembic/env.py), [Makefile](../../Makefile) |
| Modelos `Order`, `Fulfillment`, `OrderItem`, `OrderStatusHistory`, `FulfillmentStatusHistory` | **No existen** | Crear |
| Máquinas de estado en código | **No existen** | Crear |
| Schemas, services, repositorios, routers del dominio Órdenes | **No existen** | Crear |
| Factory de tests para órdenes | **No existe** | Crear |

## Decisiones cerradas

| Decisión | Resolución |
|---|---|
| **O5 — `Order.DELIVERED` materializada vs derivada** | **Derivada on-the-fly**. La derivación vive en el método `Order.display_status()` del modelo (rich-object). Si todos los Fulfillment de la Order están en `DELIVERED`, `display_status()` devuelve `DELIVERED`; si no, devuelve el `OrderStatus` persistido. La columna `status` en DB nunca toma `DELIVERED`. Cierra TODO del [ADR-001](../adr/ADR-001-order-consolidada-fulfillment-por-seller.md). |
| **Enum `OrderStatus` persistido** | `{PENDING, CONFIRMED, REJECTED, CANCELLED, REFUND_IN_PROGRESS, REFUND_PROCESSED}`. Los 3 últimos están "contemplados en el modelo" tal como pide el enunciado de la historia 12, **sin transiciones hacia ellos** definidas en la state machine del Plan 1. Plan 2 / optativas agregarán las transiciones cuando se implementen las funcionalidades. Saga internals (`INITIATED`, `STOCK_LOCK_PENDING`, `STOCK_LOCKED`, `PAYMENT_LINK_PENDING`) quedan para Plan 2. |
| **Enum `OrderDisplayStatus` (solo response schema)** | `{PENDING, CONFIRMED, REJECTED, CANCELLED, REFUND_IN_PROGRESS, REFUND_PROCESSED, DELIVERED}`. Es lo que devuelve el response al cliente. La unión persistido + `DELIVERED`. |
| **Enum `FulfillmentStatus`** | `{CONFIRMED, PREPARING, SHIPPED, DELIVERED}` con transiciones `CONFIRMED→PREPARING→SHIPPED→DELIVERED`. |
| **Historial** | Endpoint separado `GET /orders/{order_id}/history` con merge de `OrderStatusHistory` + `FulfillmentStatusHistory` por `created_at desc`. El detalle `GET /orders/{order_id}` no incluye historial. |
| **Forma del avance de fulfillment** | Dos endpoints separados: `PUT /fulfillments/{id}/prepare` y `PUT /fulfillments/{id}/ship` (con `trackingCode?` solo en `/ship`). Más explícito a nivel REST. |
| **Autorización fallida** | `403 Forbidden` cuando el recurso existe pero el `X-User-Profile-ID` no es dueño. `404` solo si no existe. El service primero hace `get_by_id`; si no existe, `NotFoundError` (→ 404); si existe pero `buyer_id`/`seller_id` no matchea, `PermissionsError` (→ 403). |
| **Patrón de modelo** | **Rich-object**: atributos privados `_x` con `mapped_column("x", ...)`, accessors públicos `x()`, constructor con validaciones de invariantes, métodos de dominio que mutan estado + agregan history en la misma operación. Imitamos [app/repositories/models/product.py](../../app/repositories/models/product.py). Las validaciones de transición viven **inline en el modelo** — no se usa módulo `state_machines/` separado (decisión 2026-05-30). |
| **PKs del dominio Órdenes** | **`IntPK` secuencial** (igual que Profiles). Consistencia con el resto del repo. La seguridad contra enumeración la resuelven el Gateway (JWT) + las restricciones de autorización en cada endpoint. No se usa `UuidPK` — se elimina si fue agregado en CP-1.1. |
| **Estructura del PR** | **1 PR único** con 6 commits atómicos (uno por CP). Cada commit deja CI verde. |
| **Coverage Plan 1** | Subir threshold del `Makefile` de **50% → 60%** en CP-1.6. Si al ejecutar nos quedamos cortos, se baja a 55% antes de cerrar (con nota en el plan). Trayectoria al 70% del enunciado se completa en P4. |
| **Tests aislados de modelo** | **Sí se escriben**: cada modelo rich-object tiene comportamiento (validaciones del constructor + transiciones + derivaciones) que merece test directo. Los tests de transiciones son **pura unidad sin DB** — objetos creados en memoria, sin `db_session`. Para `confirm_delivery()` que accede a `self._order`, se setea `fulfillment._order = order` explícitamente. |
| **Factory de tests** | **No se usa factory**. Cada clase de test arma su escenario con helpers privados `_xxx()` (ej. `_order()`, `_fulfillment_in(status)`, `_seller()`, `_buyer()`). Convencion CLAUDE.md ya era correcta — la decisión anterior de crear `tests/factories/orders.py` queda revertida. |
| **Partial unique index** | Se incluye en CP-1.1 con `WHERE status IN ('PENDING')` (los estados internos de la saga llegarán en Plan 2 cuando se agreguen al enum; el index se extenderá entonces). |
| **Convención de commits** | Cumple con `commitlint.config.mjs`: tipo del set `{feat, fix, docs, style, refactor, test, chore, revert, perf, ci, build}`, subject ≤ 72 chars, imperativo, sin punto final, scope `orders`. Body opcional. |
| **Naming de migraciones Alembic** | Numeradas secuencialmente con padding de 4 dígitos: `0001_<slug>.py`, `0002_<slug>.py`, etc. Implementado vía hook `process_revision_directives` en [alembic/env.py](../../alembic/env.py) que reemplaza el hash autogenerado por `max(existing) + 1` formateado a 4 dígitos. |
| **Campos eliminados de `Order`** (2026-05-30) | Se sacan `billing_info` (Pagos maneja datos de pago), `receiver_name` (no lo pide el enunciado), `payment_session_id` (Pagos lo gestiona, nos llama con `order_id`), `payment_link` (Pagos es idempotente por `order_id` — el FRONT usa POST /orders/checkout para obtenerlo). `Order.__init__` queda con: `id, buyer_id, total_amount, status, shipping_address`. |
| **Campos eliminados de history** (2026-05-30) | `OrderStatusHistory`: se sacan `reason` (sin CA) y `metadata` JSONB (dedup del callback usa business-state, no stripe_event_id). `FulfillmentStatusHistory`: se saca `metadata` JSONB (`tracking_code` vive en `Fulfillment.tracking_code`). |
| **Migración** | La 0001 se regenera limpia desde cero (borrar archivo, editar modelos, `make db-migration`). PKs son `SERIAL` / `INTEGER` (no UUID). |
| **Estructura Order/OrderItem/Fulfillment** (2026-05-30) | `OrderItem` cuelga de `Order` (no de `Fulfillment`). Lleva `seller_id` propio. Se crea al inicio del checkout junto con la Order (precio congelado). `Fulfillment` es solo el registro logístico del vendedor — se crea cuando la Order pasa a `CONFIRMED`, uno por `seller_id` distinto en los items. Link implícito: `OrderItem WHERE order_id = F.order_id AND seller_id = F.seller_id`. Sin FK directa entre ambos. |
| **Headers de identidad** (2026-05-30) | `X-User-ID` = Firebase UID. `X-User-Profile-ID` = profile_id (lo que usamos como `buyer_id`/`seller_id`). `UserDependency` ya implementa esto correctamente. |
| **Endpoints internos** (2026-05-30) | No se implementa Bearer token ni dependency de verificación. Cloud Run maneja la seguridad a nivel de red. |

## Checkpoints

---

### CP-1.1 — Modelos SQLAlchemy rich-object + migración inicial + enums

**Estado:** completed

**Idea / Por qué**

Aterrizar el esqueleto persistido del dominio (5 tablas + enums) con el patrón rich-object del repo. Los modelos llegan con su comportamiento de dominio (validaciones del constructor, métodos de mutación). Sin tests aislados todavía (los del modelo llegan en CP-1.2 cuando las state machines estén disponibles para que los métodos de mutación las invoquen).

Decisión interna: separar este CP del que arma las state machines y los tests permite que el commit deje CI verde aunque los métodos de mutación aún no se ejecuten desde nada — el código compila, la migración corre, los archivos están importables y `make check` queda limpio.

**Tests a escribir**

Ninguno en este CP. Los tests de modelo llegan en CP-1.2 (donde aterrizan las state machines que los métodos usan).

**Implementación**

Archivos a **crear**:

- `app/services/models/order_status.py` — `StrEnum` con `PENDING, CONFIRMED, REJECTED, CANCELLED, REFUND_IN_PROGRESS, REFUND_PROCESSED`.
- `app/services/models/order_display_status.py` — `StrEnum` con los anteriores + `DELIVERED`. Para responses.
- `app/services/models/fulfillment_status.py` — `StrEnum` con `CONFIRMED, PREPARING, SHIPPED, DELIVERED`.
- `app/services/models/order_actor_type.py` — `StrEnum` con `payment_service, system_ttl_job, buyer, admin, order_service`.
- `app/services/models/fulfillment_actor_type.py` — `StrEnum` con `seller, buyer`.
- `app/repositories/models/order.py` — `Order` rich-object (ver detalle abajo).
- `app/repositories/models/fulfillment.py` — `Fulfillment` rich-object.
- `app/repositories/models/order_item.py` — `OrderItem` rich-object.
- `app/repositories/models/order_status_history_record.py` — `OrderStatusHistoryRecord` rich-object append-only.
- `app/repositories/models/fulfillment_status_history_record.py` — `FulfillmentStatusHistoryRecord` rich-object append-only.
- `alembic/versions/0001_create_orders_tables.py` — migración escrita manualmente (no autogenerada — el repo todavía no tenía una base, y el partial unique index requiere `postgresql_where`). Incluye el index.

Archivos a **modificar**:

- `app/repositories/models/base_model.py` — agregar `Money = Annotated[Decimal, mapped_column(Numeric(10, 2))]`. **No** agregar `UuidPK` — los modelos de Órdenes usan `IntPK` (igual que Profiles).
- `app/repositories/models/__init__.py` — re-exportar los nuevos modelos para que Alembic los descubra vía `Base.metadata`.
- `alembic/env.py` — agregar hook `process_revision_directives` que renumera los rev_id autogenerados a `0001`, `0002`, etc.

**Forma del modelo rich-object (ejemplo Order)**:

```python
class Order(Base):
    __tablename__ = "orders"

    _id: Mapped[IntPK] = mapped_column("id")
    _buyer_id: Mapped[Str] = mapped_column("buyer_id", nullable=False, index=True)
    _total_amount: Mapped[Money] = mapped_column("total_amount", nullable=False)
    _status: Mapped[Str] = mapped_column("status", nullable=False)
    _shipping_address: Mapped[LargeStr] = mapped_column("shipping_address", nullable=False)
    _created_at: Mapped[AutoDateTime] = mapped_column("created_at", nullable=False)
    _updated_at: Mapped[AutoDateTime] = mapped_column("updated_at", nullable=False)

    _items: Mapped[list["OrderItem"]] = relationship(back_populates="_order", cascade="all, delete-orphan")
    _fulfillments: Mapped[list["Fulfillment"]] = relationship(back_populates="_order", cascade="all, delete-orphan")
    _status_history: Mapped[list["OrderStatusHistoryRecord"]] = relationship(
        back_populates="_order",
        order_by="desc(OrderStatusHistoryRecord._created_at)",
        cascade="all, delete-orphan",
    )

    def __init__(self, id, buyer_id, total_amount, status, shipping_address):
        if total_amount <= 0: raise ValueError(...)
        if not shipping_address: raise ValueError(...)
        # ... más validaciones
        self._id = id
        # ... asigna el resto

    # Accessors públicos
    def id(self) -> int: return self._id
    def buyer_id(self) -> str: return self._buyer_id
    def total_amount(self) -> float: return self._total_amount
    def status(self) -> OrderStatus: return OrderStatus(self._status)
    def items(self) -> list["OrderItem"]: return self._items
    def fulfillments(self) -> list["Fulfillment"]: return self._fulfillments
    def status_history(self) -> list["OrderStatusHistoryRecord"]: return self._status_history

    # Derivación (lógica de dominio en el modelo, no en el service)
    def display_status(self) -> OrderDisplayStatus:
        if self.status() == OrderStatus.CONFIRMED and self._all_fulfillments_delivered():
            return OrderDisplayStatus.DELIVERED
        return OrderDisplayStatus(self._status)

    def _all_fulfillments_delivered(self) -> bool:
        return bool(self._fulfillments) and all(
            f.status() == FulfillmentStatus.DELIVERED for f in self._fulfillments
        )
```

**Forma del modelo OrderItem** (cuelga de Order, tiene seller_id):

```python
class OrderItem(Base):
    __tablename__ = "order_items"

    _id: Mapped[IntPK] = mapped_column("id")
    _order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), nullable=False)
    _seller_id: Mapped[Str] = mapped_column("seller_id", nullable=False, index=True)
    _product_id: Mapped[Str] = mapped_column("product_id", nullable=False)
    _title: Mapped[Str] = mapped_column("title", nullable=False)
    _quantity: Mapped[int] = mapped_column("quantity", nullable=False)
    _unit_price: Mapped[Money] = mapped_column("unit_price", nullable=False)

    _order: Mapped["Order"] = relationship("Order", back_populates="_items")
```

**Forma del modelo Fulfillment** (solo logística, sin items propios):

```python
class Fulfillment(Base):
    __tablename__ = "fulfillments"

    _id: Mapped[IntPK] = mapped_column("id")
    _order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), nullable=False)
    _seller_id: Mapped[Str] = mapped_column("seller_id", nullable=False, index=True)
    _status: Mapped[Str] = mapped_column("status", nullable=False)
    _tracking_code: Mapped[Str | None] = mapped_column("tracking_code", nullable=True)
    _created_at: Mapped[AutoDateTime] = ...
    _updated_at: Mapped[AutoDateTime] = ...

    _order: Mapped["Order"] = relationship("Order", back_populates="_fulfillments")
    _status_history: Mapped[list["FulfillmentStatusHistoryRecord"]] = relationship(...)

    # Métodos de mutación (cuerpo en CP-1.2)
    def advance_to_preparing(self, seller: User) -> None: ...
    def advance_to_shipped(self, seller: User, tracking_code: str | None) -> None: ...
    def confirm_delivery(self, buyer: User) -> None: ...
```

El acceso a los items del fulfillment se hace desde el service: `[i for i in order.items() if i.seller_id() == fulfillment.seller_id()]`.

Notas técnicas:
- `unit_price`: `Numeric(10, 2)` vía type alias `Money` en `base_model.py`.
- Las tablas de history **sin cascade delete** (append-only).
- `Order.items` y `Order.fulfillments`: cascade `all, delete-orphan`.

**Mensaje del commit**

```
feat(orders): add domain models and initial migration
```

---

### CP-1.1b — Limpieza: alinear modelos con decisiones cerradas

**Estado:** completed

**Idea / Por qué**

CP-1.1 fue commiteado con decisiones desactualizadas (PKs UUID, campos que quedaron fuera del scope, `OrderItem` colgando de `Fulfillment`). Este CP aplica todas las correcciones para que el código refleje exactamente lo decidido en sesión 2026-05-30.

**Cambios aplicados**

- `base_model.py`: eliminado `UuidPK` (los modelos de Órdenes usan `IntPK` secuencial, igual que Profiles).
- `order.py`: `IntPK`, removidos `billing_info`, `receiver_name`, `payment_session_id`, `payment_link`; agregado `_items` relationship.
- `order_item.py`: `IntPK`, FK ahora apunta a `orders.id` (no a `fulfillments.id`), agregado `_seller_id`.
- `fulfillment.py`: `IntPK`, `_order_id` int, eliminado `_items` relationship, corregido `advance_to_shipped` (sin `metadata`).
- `order_status_history_record.py`: `IntPK`, eliminados `_reason` y `_metadata`.
- `fulfillment_status_history_record.py`: `IntPK`, eliminado `_metadata`.
- `tests/repositories/models/test_fulfillment.py`: reescrito como unit puro sin DB (`db_session` eliminado, objetos en memoria, `f._order = order` seteado explícitamente).
- `alembic/versions/0001_create_orders_tables.py`: borrado (se regenera con `make db-migration`).

**Decisión de sesión (2026-05-30)**: validaciones de transición quedan **inline en el modelo** — no se crea módulo `state_machines/` separado. Más simple, más orientado a objetos.

**Mensaje del commit**

```
fix(orders): complete model cleanup — IntPK, OrderItem→Order, drop unused fields
```

---

### CP-1.2 — Repositorios + tests de modelo

**Estado:** completed

**Idea / Por qué**

Cubrir lo mínimo necesario para que CP-1.3 y CP-1.4 puedan codear sus services sin reinventar nada: el repositorio para las consultas que necesita el listado del comprador y los tests de dominio del modelo Order.

> Aplicado [[feedback-minimum-viable-implementation]]: las validaciones de transición quedan inline en el modelo (no hay módulo state_machines/). `FulfillmentRepository` se crea en CP-1.4 cuando el `FulfillmentService` lo necesite. Métodos extra del `OrderRepository` para history se agregan en CP-1.4.

**Nota de revisión (2026-05-30)**: No se crea módulo `state_machines/`. Las validaciones de transición quedan inline en el modelo Fulfillment (ya estaban implementadas en CP-1.1b). Tests de Fulfillment ya escritos en CP-1.1b.

**Tests a escribir**

_Capa Model — solo `display_status` de Order (lógica no trivial)_
- `test_display_status_returns_persisted_when_no_fulfillments`.
- `test_display_status_returns_delivered_when_all_fulfillments_delivered`.
- `test_display_status_returns_persisted_when_some_fulfillments_not_delivered`.
- `test_display_status_returns_persisted_for_rejected_regardless_of_fulfillments`.

_Capa Repository_
- `test_list_by_buyer_returns_orders_ordered_by_created_at_desc`.
- `test_list_by_buyer_filters_by_status`.

**Implementación**

Archivos a **crear**:

- `app/repositories/order_repository.py` — `OrderRepository(db: Session)`:
  - `save(order: Order) -> Order` — `db.add()` + `flush()` (el service controla el commit).
  - `get_by_id(order_id: int) -> Order | None` (eager-load `_items`, `_fulfillments`, `_status_history`).
  - `list_by_buyer(buyer_id: str, status: OrderStatus | None, limit: int, offset: int) -> tuple[list[Order], int]` (count separado, order by `_created_at desc`).
- `tests/repositories/models/test_order.py` — tests de `display_status` **sin DB**.
- `tests/repositories/test_order_repository.py` — tests de `list_by_buyer` con DB real.

**Patrón de helpers para tests de modelo (sin DB)**:

```python
class TestFulfillment:
    # sin fixture de db_session

    def _order(self, buyer_id: str = "buyer_001") -> Order:
        return Order(
            id=1,
            buyer_id=buyer_id,
            total_amount=Decimal("100.00"),
            status=OrderStatus.CONFIRMED,
            shipping_address="Av. Corrientes 1234, CABA",
        )

    def _fulfillment_in(self, status: FulfillmentStatus) -> Fulfillment:
        order = self._order()
        f = Fulfillment(id=1, order_id=order.id(), seller_id="seller_001", status=status)
        f._order = order
        return f

    def _seller(self) -> User:
        return User(user_id="uid_seller", user_profile_id="seller_001", user_role=UserRole.CUSTOMER)

    def _buyer(self) -> User:
        return User(user_id="uid_buyer", user_profile_id="buyer_001", user_role=UserRole.CUSTOMER)
```

**Lo que NO se hace acá** (se sumará cuando se necesite):

- `OrderStatusMachine` y sus tests → Plan 2 (cuando se ejerciten transiciones de Order en el checkout).
- `FulfillmentRepository` (`get_by_id`, `save`, `list_status_history_by_order_id`) → CP-1.4 cuando el `FulfillmentService` lo necesite.
- Métodos `add_status_history_record` y `list_status_history_by_order_id` del `OrderRepository` → CP-1.4 cuando `get_order_history` los necesite.
- Tests aislados de state machine → cobertura llega vía los tests de transiciones del modelo Fulfillment.
- Tests aislados de `OrderItem` → cobertura llega vía detalle de orden en CP-1.3.

**Mensaje del commit**

```
feat(orders): add OrderRepository with list_by_buyer and get_by_id
```

---

### CP-1.3 — Listado y detalle del comprador (`GET /orders/me`, `GET /orders/{id}`)

**Estado:** in_progress

**Idea / Por qué**

Cubrir la **historia 13** completa (listado paginado del comprador) y la mitad de la historia 12 (detalle de una orden). La derivación de `display_status` ya vive en el modelo (CP-1.1/1.2); el service solo orquesta auth + delega al modelo + serializa.

**Tests a escribir**

_Capa Service_ (repo mockeado con `MagicMock(spec=OrderRepository)`)
- `test_list_my_orders_delegates_to_repo` — verifica que `list_by_buyer` recibe los params correctos y retorna la tupla.
- `test_list_my_orders_passes_status_filter_to_repo` — verifica que `status=CONFIRMED` se pasa al repo.
- `test_list_my_orders_returns_empty_when_no_orders`.
- `test_get_my_order_returns_order` — repo devuelve orden, service la retorna.
- `test_get_my_order_raises_not_found_when_order_does_not_exist` — `match="Order 1 not found"`.
- `test_get_my_order_raises_permissions_error_when_buyer_is_not_owner`.

> `display_status` no se testa en capa service: ya cubierto en `test_order.py` (model) y el service solo delega.

_Capa Router_ (DB real vía conftest, setup usa `OrderRepository.save()`)
- `test_get_orders_me_returns_200_with_paginated_list`.
- `test_get_orders_me_returns_total_count_and_pagination_metadata` — crea 2 órdenes, pide `limit=1`, verifica `total=2`.
- `test_get_orders_me_supports_status_filter_query_param`.
- `test_get_orders_me_returns_400_when_status_query_param_is_invalid` — el `RequestValidationError` handler mapea a 400, no 422.
- `test_get_orders_me_returns_400_when_user_profile_id_header_missing`.
- `test_get_order_by_id_returns_200_with_full_detail` — verifica `id`, `buyerId`, `status`, `shippingAddress`, `items`, `fulfillments`.
- `test_get_order_by_id_returns_404_when_does_not_exist`.
- `test_get_order_by_id_returns_403_when_buyer_is_not_owner`.

> `test_get_order_by_id_response_includes_display_status_delivered_when_derived` se posterga a CP-1.4 donde existirá `FulfillmentRepository.save()` para armar el escenario completo sin saltear el repo.

**Checklist de archivos**

- [ ] **`app/services/order_service.py`** — `OrderService(order_repo: OrderRepository)`:
  - `list_my_orders(buyer_id, status, limit, offset) -> tuple[list[Order], int]` — delega directo a `order_repo.list_by_buyer`.
  - `get_my_order(order_id, buyer_id) -> Order` — `NotFoundError` si no existe, `PermissionsError` si `buyer_id != order.buyer_id()`.

- [ ] **`app/api/schemas/order_schemas.py`** — schemas con `alias_generator=to_camel`:
  - `OrderItemResponseSchema` — `id, seller_id, product_id, title, quantity, unit_price` + `from_model(item)`.
  - `FulfillmentResponseSchema` — `id, seller_id, status, tracking_code, created_at, updated_at` + `from_model(f)`.
  - `OrderSummaryResponseSchema` — `id, buyer_id, total_amount, status (= display_status), created_at` + `from_model(order)`.
  - `OrderDetailResponseSchema` — Summary + `shipping_address, updated_at, items[], fulfillments[]` + `from_model(order)`.
  - `OrdersListResponseSchema` — `items[], total, limit, offset`.

- [ ] **`app/api/routers/order_router.py`** — `APIRouter(prefix="/orders", tags=["orders"])`:
  - `GET /me` → `list_my_orders(status: OrderStatus | None = None, limit: int = 10, offset: int = 0)`.
  - `GET /{order_id}` → `get_my_order`.
  - Nota: importar `status` de FastAPI como `http_status` para evitar colisión con el query param `status`.

- [ ] **`app/api/routers/routes.py`** — agregar `order_router`.

- [ ] **`tests/services/test_order_service.py`** — 6 tests, repo mockeado.

- [ ] **`tests/api/routers/test_order_router.py`** — 8 tests, DB real.
  - `setup` recibe `db_session` + `api_client`; crea `OrderRepository(db=db_session)` para setup.
  - `_order(buyer_id, status)` helper que llama `self._repo.save(Order(...))`.
  - `_auth_headers(profile_id)` helper que devuelve los 3 headers.

**Mensaje del commit**

```
feat(orders): historia 13 - listado y detalle de mis ordenes
```

---

### CP-1.4 — Endpoints de fulfillment + endpoint de historial

**Estado:** completed

**Idea / Por qué**

Cerrar la **historia 12**: endpoints del seller (`/prepare`, `/ship`), endpoint del buyer (`/confirm-delivery`), detalle del fulfillment para el seller, y endpoint de historial merged. Como la lógica de transición vive en los métodos del modelo, los services son finos.

**Tests a escribir**

_Capa Service_
- `test_get_fulfillment_returns_fulfillment_for_owner_seller`.
- `test_get_fulfillment_raises_permissions_error_when_not_owner`.
- `test_get_fulfillment_raises_not_found_when_does_not_exist`.
- `test_prepare_fulfillment_delegates_to_model_and_persists`.
- `test_prepare_fulfillment_raises_permissions_error_when_not_owner_seller`.
- `test_prepare_fulfillment_propagates_domain_error_from_model_when_not_in_confirmed`.
- `test_ship_fulfillment_delegates_to_model_with_tracking_code`.
- `test_ship_fulfillment_works_without_tracking_code`.
- `test_ship_fulfillment_propagates_domain_error_when_not_in_preparing`.
- `test_confirm_delivery_delegates_to_model_and_persists`.
- `test_confirm_delivery_propagates_permissions_error_from_model_when_not_buyer_of_order`.
- `test_get_order_history_merges_order_and_fulfillment_histories_by_created_at_desc`.
- `test_get_order_history_raises_permissions_error_when_buyer_is_not_owner`.
- `test_get_order_history_raises_not_found_when_order_does_not_exist`.

_Capa Router_
- `test_get_fulfillment_returns_200_for_seller`.
- `test_get_fulfillment_returns_403_for_non_owner_seller`.
- `test_get_fulfillment_returns_404_when_does_not_exist`.
- `test_put_prepare_fulfillment_returns_200_and_advances_status`.
- `test_put_prepare_fulfillment_returns_409_when_not_in_confirmed`.
- `test_put_prepare_fulfillment_returns_403_when_not_owner_seller`.
- `test_put_ship_fulfillment_returns_200_and_persists_tracking_code`.
- `test_put_ship_fulfillment_returns_200_when_no_tracking_code_in_body`.
- `test_put_ship_fulfillment_returns_409_when_not_in_preparing`.
- `test_put_confirm_delivery_returns_200_and_advances_status`.
- `test_put_confirm_delivery_returns_403_when_buyer_is_not_owner_of_order`.
- `test_put_confirm_delivery_returns_409_when_not_in_shipped`.
- `test_get_order_history_returns_merged_timeline`.
- `test_get_order_history_returns_403_when_buyer_is_not_owner`.

**Implementación**

Archivos a **crear**:

- `app/services/fulfillment_service.py` — `FulfillmentService(fulfillment_repo, order_repo)`:
  - `get_fulfillment(fulfillment_id, seller_id) -> Fulfillment`.
  - `prepare(fulfillment_id, seller: User) -> Fulfillment` — busca, valida ownership (`fulfillment.seller_id() == seller.profile_id()`), llama `fulfillment.advance_to_preparing(seller)`, persiste.
  - `ship(fulfillment_id, seller: User, tracking_code) -> Fulfillment` — análogo.
  - `confirm_delivery(fulfillment_id, buyer: User) -> Fulfillment` — busca, llama `fulfillment.confirm_delivery(buyer)` (el modelo valida ownership internamente vía `buyer.profile_id() == order.buyer_id()`), persiste.
  - `get_order_history(order_id, buyer: User) -> list[HistoryEvent]` — valida ownership de la order + dos queries (`OrderStatusHistoryRecord` y `FulfillmentStatusHistoryRecord`) + merge en memoria.
- `app/services/models/history_event.py` — `dataclass` `HistoryEvent(level, from_status, to_status, actor_type, actor_id, reason, metadata, created_at)`.
- `app/api/schemas/fulfillment_schemas.py`:
  - `FulfillmentDetailResponseSchema`.
  - `ShipFulfillmentRequestSchema` — `{trackingCode: str | None}`.
  - `OrderHistoryEventResponseSchema`.
  - `OrderHistoryResponseSchema` — `{events: list[...]}`.
- `app/api/routers/fulfillment_router.py` — `APIRouter(prefix="/fulfillments", tags=["fulfillments"])`:
  - `GET /{fulfillment_id}` (seller).
  - `PUT /{fulfillment_id}/prepare` (seller, sin body).
  - `PUT /{fulfillment_id}/ship` (seller, body con `trackingCode?`).
  - `PUT /{fulfillment_id}/confirm-delivery` (buyer, sin body).
- En `app/api/routers/order_router.py` (CP-1.3): agregar `GET /{order_id}/history`.
- `tests/services/test_fulfillment_service.py`.
- `tests/api/routers/test_fulfillment_router.py`.
- Tests adicionales en `tests/api/routers/test_order_router.py` para `GET /{order_id}/history`.

Archivos a **modificar**:

- `app/main.py` — incluir el router de fulfillments.

**Mensaje del commit**

```
feat(orders): historia 12 - estado y seguimiento de fulfillment
```

---

### CP-1.5 — Revisión cruzada con el enunciado y ajustes

**Estado:** completed

**Idea / Por qué**

Antes de cerrar el plan, hacer una pasada de **revisión activa**: re-leer los CAs de las historias 12 y 13 del enunciado y verificar uno por uno que tienen un test automático que los cubre. Si encuentro gaps, sumar tests (o reportar como deuda). Este CP es bisagra: detecta problemas que CP-1.1 a 1.4 puedan haber dejado.

**Actividad de revisión**

1. Re-leer [docs/enunciado.md:605-682](../enunciado.md#L605) (historias 12 y 13).
2. Para cada CA, identificar qué test(s) lo cubren. Armar tabla:

   | Historia | CA | Test(s) que lo cubre(n) | Status |
   |---|---|---|---|
   | 12 | CA 1 — ver estado, historial, items | `test_get_order_by_id_returns_200_with_full_detail` + `test_get_order_history_returns_merged_timeline` | ✓ |
   | 12 | CA 2 — persistencia consistente | (verificar) | ✓ / gap |
   | 12 | "estados optativas en el modelo" | `test_order_status_machine_*` + `test_order_init_*` (verificar que el enum acepta los 3 valores) | ✓ / gap |
   | 13 | CA 1 — listado ordenado, estado/total/fecha | `test_get_orders_me_returns_200_with_paginated_list` | ✓ |
   | 13 | CA 2 — detalle: items, cantidades, precios, estado, historial | (verificar que el response del detalle incluye items con cantidades y precios) | ✓ / gap |
   | 13 | CA 3 — filtro por estado | `test_get_orders_me_supports_status_filter_query_param` | ✓ |

3. Si algún CA está sin test, escribir el test.
4. Verificar que la **migración aplica limpia sobre DB nueva** (`make db-upgrade` desde una DB sin estado). Verificar que `db-rollback` también funciona.

**Tests a escribir**

Solo los que aparezcan como gap durante la revisión (idealmente 0).

**Implementación**

- Si la revisión genera tests adicionales, este CP es 1 commit `test(orders): cover remaining CA gaps for historias 12 y 13`. Si no, el CP queda **sin commit** y solo deja la tabla de revisión como artefacto en el archivo del plan (sección "Notas de ejecución").

**Mensaje del commit (si genera commit)**

```
test(orders): cover remaining CA gaps for historias 12 y 13
```

---

### CP-1.6 — Cierre del plan: coverage + docs + lecciones aprendidas

**Estado:** completed

**Idea / Por qué**

Cierre formal: subir el threshold de coverage, actualizar la documentación, **identificar y discutir lecciones aprendidas** y decidir en qué docs del repo van.

**Actividad de cierre**

**Parte A — Bumping y docs:**

- [Makefile](../../Makefile) — `--cov-fail-under=50` → `--cov-fail-under=60`. Si al correr `make test` no llegamos al 60%, dejarlo en 55% y documentar en "Notas de ejecución".
- [docs/orders_roadmap.md](../orders_roadmap.md) — marcar Plan 1 como completado ✅, agregar referencia al archivo del plan.
- [docs/plans/plan-1-modelo-orden-y-seguimiento.md](#) — frontmatter `estado: cerrado`, `fecha_cierre`, lista de hashes en `commits:`. Marcar todos los CPs como `completed`.

**Parte B — Lecciones aprendidas (discusión interactiva con el usuario):**

Al final del CP-1.6, antes de hacer el commit, **listar las lecciones que aparecieron durante la ejecución**. Para cada una, proponer al usuario dónde volcarla (CLAUDE.md, README.md, memory, o ninguna). Plantillas:

| Lección candidato | Dónde proponer volcar |
|---|---|
| _(durante CP-1.1)_ Si pasó algo no obvio con el patrón rich-object o type aliases | CLAUDE.md (sección "Convención de archivos") o memory |
| _(durante CP-1.2)_ Si la factory de tests reveló algo no obvio sobre history append-only | CLAUDE.md (sección "Testing — capas y convenciones") |
| _(durante CP-1.3/1.4)_ Si la derivación de display_status en el modelo (vs service) reveló pros/contras | CLAUDE.md o ADR-001 (anexo) |
| _(durante CP-1.5)_ Si la revisión cruzada con el enunciado encontró gaps sistemáticos | CLAUDE.md (sección de workflow) |
| _(general)_ Lecciones sobre convenciones de commits, tests skipeados, etc. | feedback al CLAUDE.md |

La discusión se hace **antes del commit de cierre**, usando AskUserQuestion para ofrecer las lecciones encontradas y dónde volcarlas. Sólo después se hace el commit final.

Memory (fuera del repo): actualizar [[project-orders-arch-decisions]] cerrando O5 con "→ derivada on-the-fly, implementada en Plan 1, vive en el método `Order.display_status()` del modelo". Si surgió alguna nueva decisión (D12+), agregarla.

**Mensaje del commit**

```
docs(orders): close plan 1 - modelo y estado/seguimiento
```

---

## Definition of Done del plan

- `make test` verde, cobertura ≥ **60%** (o 55% con nota si nos quedamos cortos).
- `make check` verde (Ruff format + lint + Mypy).
- CI verde en la PR del plan.
- **Cada CA de las historias 12 y 13 tiene al menos un test automático identificado en la tabla de CP-1.5** (no solo "los CAs están cubiertos" — la tabla nombra los tests concretos).
- Migración aplica limpia sobre DB nueva (verificado en CP-1.5) y soporta rollback.
- OpenAPI generado (`make docs`) expone los 6 endpoints nuevos.
- Documentos actualizados: [CLAUDE.md](../../CLAUDE.md) (si hay lecciones que volcar), [docs/orders_roadmap.md](../orders_roadmap.md) (Plan 1 ✅), memory `project-orders-arch-decisions` (O5 cerrada, D12+ si aplica).
- Todos los CPs marcados `[x]` en la sección Progreso y `Estado: completed` en cada CP.
- Plan frontmatter cerrado con hashes.
- **Sección "Lecciones aprendidas" del plan completa con la decisión de a qué doc fue cada lección.**

## Threshold de coverage del plan

- Al arrancar el plan: **50%** (heredado de Plan 0).
- Al cerrar el plan: **60%** (subir en CP-1.6).
- Trayectoria objetivo: P0 → 50% / **P1 → 60%** / P2 → 65% / P3 → 67% / P4 → 70%.

## Verificación end-to-end

> Cómo probar el plan completo además de la suite automática.

1. `make db-upgrade` — la migración aplica limpia sobre una DB nueva (esto se hace explícitamente en CP-1.5).
2. `make test-only ARGS="tests/api/routers/test_order_router.py tests/api/routers/test_fulfillment_router.py"` — pasan los tests de routers nuevos.
3. `make run-dev` — la app levanta sin error.
4. Con `curl` o el OpenAPI generado, llamar a `GET /orders/me` con los headers de un buyer ficticio que tiene órdenes pre-cargadas (seed manual o factory en script de exploración) y verificar el JSON. Idem para los demás endpoints.
5. `make docs` — el `openapi.json` regenera y aparecen los 6 endpoints.

## Fuera de alcance del plan

- `POST /orders/checkout` y toda la saga interna (`INITIATED → ... → PENDING`) → Plan 2.
- `POST /internal/orders/{id}/payment-events` (callback de Pagos) → Plan 2.
- Clients HTTP a Productos / Carrito / Pagos → Plan 2.
- Cron / TTL job para `PENDING` → postergado (D6).
- `GET /sales/me` (listado del vendedor) → Plan 3.
- `GET /admin/orders` y `GET /admin/orders/{id}` → Plan 4.
- **Transiciones** hacia `CANCELLED` / `REFUND_*` desde código → Plan 2 (saga) y optativas (no en alcance). Los **estados** sí están en el enum del Plan 1 por requerimiento del enunciado.
- Estados internos de la saga (`INITIATED`, etc.) → Plan 2.
- Tests de la `UserDependency` aislada → no se escriben (cobertura llega vía routers de Órdenes).
- Borrado de código del dominio Profiles → revisado durante Plan 0, queda como referencia.

## Resumen de commits

> Se completa conforme avanza la ejecución.

| CP | Tipo | Mensaje | Hash |
|----|---|---|---|
| 1.1 | feat | `feat(orders): add domain models and initial migration` | — |
| 1.1b | fix | `fix(orders): complete model cleanup — IntPK, OrderItem→Order, drop unused fields` | — |
| 1.2 | feat | `feat(orders): add OrderRepository with list_by_buyer and get_by_id` | — |
| 1.3 | feat | `feat(orders): historia 13 - listado y detalle de mis ordenes` | — |
| 1.4 | feat | `feat(orders): historia 12 - estado y seguimiento de fulfillment` | — |
| 1.5 | test | `test(orders): cover remaining CA gaps for historias 12 y 13` (solo si la revisión encuentra gaps) | — |
| 1.6 | docs | `docs(orders): close plan 1 - modelo y estado/seguimiento` | — |

## Notas de ejecución

_Se llena durante la ejecución. Sirve de input para CP-1.6 (lecciones aprendidas)._

### Tabla de revisión cruzada con el enunciado (CP-1.5)

| Historia | CA | Test(s) que lo cubre(n) | Status |
|---|---|---|---|
| 12 | CA 1 — estado actual + historial + items | `test_get_order_by_id_returns_200_with_full_detail` + `test_get_order_history_returns_merged_timeline` | ✓ |
| 12 | CA 2 — persistencia del estado | `test_get_order_by_id_returns_200_with_full_detail` (crea en DB, lee de DB) | ✓ |
| 12 | CA 3 — vendedor actualiza estado | `test_put_prepare_fulfillment_returns_200_and_advances_status` + `test_put_ship_fulfillment_returns_200_and_persists_tracking_code` | ✓ |
| 12 | CA 4 — transiciones inválidas | `test_put_prepare/ship/confirm_delivery_returns_409_when_not_in_*` | ✓ |
| 12 | CA 5 — tracking code al marcar enviada | `test_put_ship_fulfillment_returns_200_and_persists_tracking_code` + `..._when_no_tracking_code` | ✓ |
| 12 | CA 6 — comprador ve tracking code en detalle | `test_get_order_by_id_shows_tracking_code_in_fulfillment` (agregado en CP-1.5) | ✓ |
| 12 | CA 7 — comprador confirma entrega | `test_put_confirm_delivery_returns_200_and_advances_status` | ✓ |
| 12 | estados CANCELLED/REFUND_* en el modelo | `OrderStatus` y `OrderDisplayStatus` los tienen (verificado en modelo) | ✓ |
| 13 | CA 1 — listado ordenado por fecha con estado/total/fecha | `test_get_orders_me_returns_200_with_paginated_list` + `test_list_my_orders_returns_orders_ordered_by_created_at_desc` | ✓ |
| 13 | CA 2 — detalle con items, cantidades, precios | `test_get_order_by_id_shows_items_with_quantities_and_prices` (agregado en CP-1.5) | ✓ |
| 13 | CA 3 — filtro por estado | `test_get_orders_me_supports_status_filter_query_param` | ✓ |

### Lecciones aprendidas (CP-1.6)

| Lección | Destino | Notas |
|---|---|---|
| `ConflictError` para transiciones inválidas, `DomainError` para invariantes del constructor | CLAUDE.md ✓ | Plan 1 arrancó con `DomainError` para transiciones → corregido en CP-1.4 |
| TDD estricto: tests primero, parada rojo→verde explícita | CLAUDE.md ✓ | El agente escribía código y tests en paralelo |
| Granularidad de commits: sub-commits por capa con parada entre cada uno | CLAUDE.md ✓ | CP-1.4 fue demasiado grande (service+router+tests de todo) |
| Lectura de archivos on-demand al arrancar sesión | CLAUDE.md ✓ | Leer solo plan+CLAUDE.md, código on-demand |
| Aislamiento de capas en tests: cada suite solo habla con su propia capa | CLAUDE.md ✓ | Tests de router usaban repo para setup — deuda marcada con TODO Plan 2 |
| O5 cerrada: `Order.display_status()` deriva DELIVERED on-the-fly | memory `project-orders-arch-decisions` ✓ | Implementado en `Order.display_status()` |

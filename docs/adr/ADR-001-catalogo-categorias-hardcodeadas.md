# ADR-001: Catálogo de categorías hardcodeado como enum

- **Status**: Accepted
- **Date**: 2026-06-24

## Context

El enunciado de Bazaar establece que las categorías de producto son predefinidas por el sistema — no es responsabilidad del vendedor crearlas — y deja al equipo la decisión de cómo administrar ese catálogo: "hardcodeadas, configuradas en base de datos, gestionadas por el administrador, etc.", pidiendo explícitamente que la decisión quede documentada.

El alcance del TP no incluye una historia de usuario para que el administrador cree, edite o elimine categorías — el enunciado solo pide que existan categorías predefinidas y que el catálogo pueda filtrarse y publicarse por categoría ("Listado y búsqueda de productos", "Filtros avanzados de búsqueda", "Publicar producto"). No hay necesidad funcional de un catálogo dinámico.

## Decision

Las categorías se modelan como un `StrEnum` fijo en código:

```python
class ProductCategory(StrEnum):
    ELECTRONICS = "electronics"
    FASHION = "fashion"
    HOME = "home"
    BOOKS = "books"
    TOYS = "toys"
    SPORTS = "sports"
    BEAUTY = "beauty"
    AUTOMOTIVE = "automotive"
    OTHER = "other"
```

(`app/services/models/product_category.py`)

- La tabla `products` persiste la categoría como columna `category` de tipo string (`Mapped[Str]`), no como foreign key a una tabla `categories` — no existe tal tabla.
- La validación de pertenencia al enum ocurre en el constructor del modelo de dominio (`Product.__init__` y los `*ProductData` de creación/edición): `if category not in ProductCategory: raise ValueError(...)`.
- No hay endpoints de administración para crear, editar o deshabilitar categorías. Agregar una categoría nueva requiere un cambio de código (nuevo valor en el enum) + una migración si se quiere normalizar datos existentes.
- El catálogo (`GET /catalog`) y la publicación (`POST /products`) consumen el mismo enum para filtrar y validar, garantizando que catálogo y publicación nunca queden desincronizados en qué valores son válidos.

## Alternatives considered

### Alternativa A — Tabla `categories` en base de datos

Modelar categorías como entidad propia (`id`, `name`, `slug`, `active`), con `products.category_id` como foreign key.

- **Por qué se descartó**: agrega una entidad, un repositorio y migraciones de datos para un catálogo que el enunciado no pide gestionar dinámicamente. El beneficio (poder agregar/desactivar categorías sin deploy) no tiene historia de usuario que lo consuma en el alcance actual del TP.

### Alternativa B — Gestión por el administrador (CRUD de categorías)

Exponer `/admin/categories` para que el administrador cree y mantenga el catálogo.

- **Por qué se descartó**: mismo problema que la Alternativa A más superficie de API y de testing adicional sin historia de usuario que la respalde. Si en el futuro el enunciado o el equipo agregan esa necesidad, la migración desde el enum actual a una tabla es acotada (un único punto de validación a reemplazar).

## Consequences

### Positivas

- Cero superficie de API adicional, cero tabla adicional, cero riesgo de catálogo de categorías desincronizado entre servicios (el enum vive en un solo lugar y es la única fuente de verdad).
- Validación en tiempo de tipo/constructor en lugar de un lookup a DB — más simple de testear (no requiere setup de datos de catálogo en cada test).
- `CatalogSort` y `ProductCategory` siguen el mismo patrón de enum único por concepto ya usado en el resto del servicio (`ProductStatus`, `ProductAdminStatus`).

### Negativas

- Agregar, renombrar o quitar una categoría requiere un cambio de código y un deploy, no una operación administrativa en caliente.
- Si en el futuro el enunciado agrega una historia de gestión dinámica de categorías, hay que migrar de enum a tabla — el punto de cambio está acotado (`ProductCategory` y los `if category not in ProductCategory` que lo validan), pero no es gratis.

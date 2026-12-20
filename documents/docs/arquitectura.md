# Arquitectura general

Bazaar es un marketplace construido como un conjunto de microservicios independientes, cada uno con su propia base de datos, detrás de un API Gateway único. Esta página documenta los dos primeros niveles del [Modelo C4](https://c4model.com/) (Contexto y Contenedores), que son transversales a todo el sistema. El tercer nivel (Componentes) es necesariamente específico de cada servicio y vive en el repo correspondiente — por ejemplo [`bazaar-orders/docs/orders_architecture_design.md`](https://github.com/2026-1c-grupo18/bazaar-orders/blob/main/docs/orders_architecture_design.md) documenta las capas internas (Router → Service → Repository → Model) del servicio de Órdenes.

Los diagramas están en [Mermaid](https://mermaid.js.org/) (diagram-as-code): se versionan como texto y GitHub los renderiza automáticamente al ver este archivo, sin depender de exportar e incrustar imágenes.

## Nivel 1 — Contexto

Bazaar como sistema único, visto desde sus actores y los sistemas externos con los que se integra.

> Nota de sintaxis: se usa `flowchart` en vez de `C4Context`/`C4Container` de Mermaid para los dos niveles — GitHub renderiza `flowchart` de forma confiable; el soporte de los bloques `C4*` en el visor de Markdown de GitHub es inconsistente.

```mermaid
flowchart LR
    Admin([Administrador])
    Usuario([Comprador / Vendedor])

    Bazaar["Bazaar<br/>(marketplace: catálogo, carrito,<br/>checkout, ventas, reviews,<br/>wishlist, notificaciones)"]

    FirebaseAuth[["Firebase Auth"]]
    Stripe[["Stripe"]]
    S3[["AWS S3"]]
    Gemini[["Google Gemini"]]

    Admin -- "administra (HTTPS)" --> Bazaar
    Usuario -- "compra / vende (HTTPS)" --> Bazaar

    Bazaar -- "autentica / valida tokens" --> FirebaseAuth
    Bazaar -- "cobra, recibe webhooks" --> Stripe
    Bazaar -- "sube y sirve imágenes" --> S3
    Bazaar -- "consulta capacidades de IA" --> Gemini
```

## Nivel 2 — Contenedores

Zoom dentro de Bazaar: los dos frontends, el API Gateway, los ocho microservicios y sus bases de datos.

```mermaid
flowchart TB
    Admin([Admin])
    Usuario([Comprador / Vendedor])

    subgraph Frontends
        Backoffice["Backoffice<br/>(Next.js / React)"]
        Mobile["Mobile App<br/>(Expo / React Native)"]
    end

    Gateway["API Gateway<br/>(NestJS)"]

    subgraph Microservicios ["Microservicios — FastAPI"]
        Orders[Orders]
        Carts[Carts]
        Payments[Payments]
        Profiles[Profiles]
        Products[Products]
        Reviews[Reviews]
        Wishlists[Wishlists]
        Notifications[Notifications]
    end

    subgraph Datos
        Postgres[(PostgreSQL 16)]
        Mongo[(MongoDB 7)]
    end

    Stripe[["Stripe"]]
    S3[["AWS S3"]]
    Gemini[["Google Gemini"]]
    FirebaseAuth[["Firebase Auth"]]

    Admin --> Backoffice
    Usuario --> Mobile

    Backoffice -- "HTTPS/JSON" --> Gateway
    Mobile -- "HTTPS/JSON" --> Gateway

    Backoffice -. autentica .-> FirebaseAuth
    Mobile -. autentica .-> FirebaseAuth
    Gateway -. "valida token" .-> FirebaseAuth

    Gateway --> Orders
    Gateway --> Carts
    Gateway --> Payments
    Gateway --> Profiles
    Gateway --> Products
    Gateway --> Reviews
    Gateway --> Wishlists
    Gateway --> Notifications

    Orders --> Postgres
    Payments --> Postgres
    Profiles --> Postgres
    Products --> Postgres
    Reviews --> Postgres
    Wishlists --> Postgres
    Carts --> Mongo

    Payments -- "pagos + webhooks" --> Stripe
    Products -- "servicio externo" --> S3
    Reviews -.-> Gemini
```

> `Notifications` está dibujado como parte de la arquitectura (así figuraba en el diagrama original del equipo), pero hoy **no está orquestado en `bazaar-compose`** — no tiene puerto asignado en el entorno local todavía. Ver [servicios.md](servicios.md).

## Nivel 3 — Componentes

Por servicio, en su propio repo. No se centraliza acá porque depende de decisiones internas de cada equipo de servicio (capas, módulos, convenciones de naming). Ejemplo de referencia: [`bazaar-orders/docs/orders_architecture_design.md`](https://github.com/2026-1c-grupo18/bazaar-orders/blob/main/docs/orders_architecture_design.md).

## Flujos críticos

El flujo de checkout (el más complejo en términos de consistencia distribuida — toca Carts, Products, Orders, Payments y Stripe) está documentado como diagrama de secuencia en [flujos/checkout.md](flujos/checkout.md).

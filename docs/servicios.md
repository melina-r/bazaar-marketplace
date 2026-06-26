# Servicios y repositorios

Bazaar está partido en un conjunto de repos independientes, todos bajo la organización [`2026-1c-grupo18`](https://github.com/2026-1c-grupo18). Cada uno tiene su propio ciclo de vida, su propio pipeline de CI/CD y su propia base de datos.

## API Gateway

| Repo | Stack | Puerto local | Rol |
| --- | --- | --- | --- |
| [bazaar-gateway](https://github.com/2026-1c-grupo18/bazaar-gateway) | NestJS | 8000 | Punto único de entrada. Valida tokens de Firebase, aplica rate limiting y propaga headers de identidad (`X-User-ID`, `X-User-Profile-ID`, `X-User-Role`) a los servicios de abajo. |

## Servicios backend

| Servicio | Repo | Puerto local | Stack | Rol |
| --- | --- | --- | --- | --- |
| Órdenes | [bazaar-orders](https://github.com/2026-1c-grupo18/bazaar-orders) | 8001 | Python / FastAPI + PostgreSQL | Orquesta el checkout (saga) y el ciclo de vida post-venta de la orden. |
| Productos | [bazaar-products](https://github.com/2026-1c-grupo18/bazaar-products) | 8002 | Python / FastAPI + PostgreSQL | Catálogo y gestión de stock. |
| Carrito | [bazaar-carts](https://github.com/2026-1c-grupo18/bazaar-carts) | 8003 | Python / FastAPI + MongoDB | Carrito de compras del comprador. |
| Pagos | [bazaar-payments](https://github.com/2026-1c-grupo18/bazaar-payments) | 8004 | Python / FastAPI + PostgreSQL + Stripe | Sesiones de pago y webhooks de Stripe. |
| Perfiles | [bazaar-profiles](https://github.com/2026-1c-grupo18/bazaar-profiles) | 8005 | Python / FastAPI + PostgreSQL | Identidad de dominio: mapea el UID de Firebase a un `profile_id`. |
| Reviews | [bazaar-reviews](https://github.com/2026-1c-grupo18/bazaar-reviews) | 8006 | Python / FastAPI + PostgreSQL | Reseñas de productos y reputación de vendedores. |
| Wishlists | [bazaar-wishlists](https://github.com/2026-1c-grupo18/bazaar-wishlists) | 8007 | Python / FastAPI + PostgreSQL | Listas de deseos del comprador. |
| Notificaciones | [bazaar-notifications](https://github.com/2026-1c-grupo18/bazaar-notifications) | — | Python / FastAPI + PostgreSQL + Expo (push) | Notificaciones push al comprador/vendedor. **Todavía no está orquestado en `bazaar-compose`.** |

Cada servicio backend tiene su propia base de datos (no se comparte esquema entre servicios) y su propio `docs/enunciado.md`, `docs/openapi.json` y, en varios casos, `docs/adr/` con las decisiones de arquitectura propias del servicio.

## Frontends

| Frontend | Repo | Stack | Rol |
| --- | --- | --- | --- |
| Mobile App | [bazaar-mobile-app](https://github.com/2026-1c-grupo18/bazaar-mobile-app) | Expo / React Native | App para compradores y vendedores. |
| Backoffice | [bazaar-backoffice](https://github.com/2026-1c-grupo18/bazaar-backoffice) | Next.js + Material UI + Storybook | Panel de administración (gestión de usuarios, moderación de productos, métricas). |

Ambos frontends hablan únicamente con el API Gateway, nunca directo con un servicio backend.

## Infraestructura compartida

| Repo | Qué resuelve |
| --- | --- |
| [bazaar-compose](https://github.com/2026-1c-grupo18/bazaar-compose) | Orquestación del stack completo en local con Docker Compose. No contiene código de aplicación, solo compose, scripts e imágenes publicadas. Ver [entorno-local.md](entorno-local.md). |
| [bazaar-gh-actions](https://github.com/2026-1c-grupo18/bazaar-gh-actions) | GitHub Actions reutilizables (ej. `deploy-cloud-run`: build + push a Artifact Registry + deploy a Cloud Run) para no duplicar lógica de CI/CD en cada repo. |
| [bazaar-python-basic-struct](https://github.com/2026-1c-grupo18/bazaar-python-basic-struct) | Template/boilerplate de referencia para los servicios backend en Python: capas Router → Service → Repository → Model, DevContainers, testing, CI/CD y migraciones con Alembic ya resueltos. |

Ver el detalle de arquitectura (cómo se conectan todos estos componentes) en [arquitectura.md](arquitectura.md).

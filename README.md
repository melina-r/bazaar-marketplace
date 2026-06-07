# Bazaar Local

Infraestructura para levantar el marketplace **Bazaar** completo en tu máquina local con
un solo comando, usando Docker Compose e imágenes publicadas en Google Artifact Registry.

Este repo **no contiene código de aplicación** — solo Docker Compose, scripts de operación
y documentación. El código de cada microservicio vive en su propio repositorio.

## Quick start

```bash
gcloud auth login                                 # solo la primera vez
cp docker/.env.local.example docker/.env.local    # completar los valores marcados con *
bash docker/start.sh
```

Guía completa con pre-requisitos, variables de entorno y troubleshooting:
[docs/local-setup.md](docs/local-setup.md).

## Servicios

| Servicio    | Puerto local | Rol                                                                |
| ----------- | ------------ | ------------------------------------------------------------------ |
| API Gateway | 8000         | Entrada principal. Valida JWT de Firebase y propaga a cada servicio. |
| Órdenes     | 8001         | Orquesta el checkout y el ciclo de vida post-venta.                |
| Productos   | 8002         | Catálogo y gestión de stock.                                       |
| Carrito     | 8003         | Carrito de compras del buyer.                                      |
| Pagos       | 8004         | Sesiones de pago con Stripe y webhooks.                            |
| Perfiles    | 8005         | Identidad: mapea Firebase UID ↔ `profile_id`.                      |
| Reviews     | 8006         | Reseñas de productos.                                              |
| Wishlists   | 8007         | Listas de deseos.                                                  |
| Postgres    | 5432         | Una base de datos por servicio (excepto Carrito).                  |
| MongoDB     | 27017        | Base de datos del servicio de Carrito.                             |

> Detalle de la arquitectura, flujo de comunicación entre servicios y headers de identidad
> propagados por el Gateway: [docs/plans/plan-local-compose.md](docs/plans/plan-local-compose.md#contexto-del-sistema-leer-completo-antes-de-ejecutar).

## Estructura del repo

```
.
├── docker/
│   ├── docker-compose.local.yml   # definición de todos los servicios
│   ├── .env.local.example         # template de variables de entorno (copiar a .env.local)
│   ├── init-databases.sh          # crea una base de datos Postgres por servicio
│   ├── start.sh / stop.sh         # levantar / parar el stack
│   ├── secrets/                   # credenciales locales (no se commitean)
│   └── data/                      # datos persistentes de Postgres y MongoDB (no se commitean)
├── docs/
│   ├── local-setup.md             # guía operativa: setup, uso diario, troubleshooting
│   └── plans/                     # planes de implementación de la infraestructura
├── .devcontainer/                 # entorno en contenedor con gcloud y Docker CLI preinstalados
└── CLAUDE.md                      # convenciones del repo para quien lo edite
```

## Documentación

- [docs/local-setup.md](docs/local-setup.md) — guía operativa completa: pre-requisitos, primer
  setup, uso diario (levantar, parar, logs, conectarse a las DBs), build local y troubleshooting.
- [docs/plans/plan-local-compose.md](docs/plans/plan-local-compose.md) — plan de origen de esta
  infraestructura: contexto del sistema, arquitectura de comunicación entre servicios y
  decisiones de diseño.
- [CLAUDE.md](CLAUDE.md) — convenciones del repo (idioma, estilo de commits, formato de los
  archivos de infraestructura).

## Licencia

[Unlicense](LICENSE) — dominio público.

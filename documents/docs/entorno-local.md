# Entorno local

Todo el stack de Bazaar se levanta en una máquina local con un solo comando, usando el repo [bazaar-compose](https://github.com/2026-1c-grupo18/bazaar-compose). Ese repo **no tiene código de aplicación** — solo Docker Compose, scripts de operación y la documentación de la infraestructura. El código de cada servicio sigue viviendo en su propio repo; `bazaar-compose` consume las imágenes ya publicadas en Google Artifact Registry.

## Quick start

```bash
gcloud auth login                                 # solo la primera vez
cp docker/.env.local.example docker/.env.local    # completar los valores marcados con *
bash docker/start.sh
```

Parar el stack:

```bash
bash docker/stop.sh                 # para y elimina contenedores
bash docker/stop.sh --reset-data    # además borra los datos de las DBs
```

Guía completa con pre-requisitos, variables de entorno y troubleshooting: [`docs/local-setup.md`](https://github.com/2026-1c-grupo18/bazaar-compose/blob/main/docs/local-setup.md) en `bazaar-compose`.

## Qué levanta

| Servicio | Puerto local |
| --- | --- |
| API Gateway | 8000 |
| Órdenes | 8001 |
| Productos | 8002 |
| Carrito | 8003 |
| Pagos | 8004 |
| Perfiles | 8005 |
| Reviews | 8006 |
| Wishlists | 8007 |
| PostgreSQL 16 | 5432 |
| MongoDB 7 | 27017 |

Notificaciones todavía no está incluido en el compose local (ver [servicios.md](servicios.md)).

## Desarrollo de un servicio puntual

Para trabajar en un solo servicio sin levantar todo el stack, cada repo de servicio backend trae su propio DevContainer (VS Code + Docker), que levanta una base de datos real aislada para ese servicio — no hace falta mockear la persistencia para correr los tests unitarios. Ver el README de cada repo (ej. [bazaar-orders](https://github.com/2026-1c-grupo18/bazaar-orders)) para el detalle.

Si necesitás que ese servicio en desarrollo local interactúe con el resto del stack levantado por `bazaar-compose`, el `docker-compose.local.yml` admite reemplazar la imagen publicada por un build local apuntando al path del repo (comentario `# Para usar build local:` junto a cada servicio).

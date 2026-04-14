# bazaar-gateway

API Gateway en **NestJS** para el TP grupal (bazar), ubicado en `tp_grupal/bazaar-gateway`. Está alineado en convenciones con el TP individual `2026-1C-IS-2`: Docker, CI, errores **RFC 7807** (`application/problem+json`), logging HTTP y tests E2E con Supertest.

## Qué hace

- **`GET /`** y **`GET /health`**: metadatos del gateway y comprobación de vida.
- **`/api/*`**: reverse proxy hacia `UPSTREAM_URL` (se quita el prefijo `/api` al reenviar).
- **Rate limiting** por IP (`@nestjs/throttler`), configurable por entorno.

## Requisitos

- Node.js **20.x**
- Docker (opcional)

```bash
nvm install && nvm use
```

## Configuración

```bash
cp .env.example .env
```

Ajustá `UPSTREAM_URL` al servicio real (o al balanceador) que debe recibir el tráfico **sin** el prefijo `/api`.

## Desarrollo

```bash
npm ci
npm run start:dev
```

## Tests

```bash
npm run test
npm run test:e2e
```

Los E2E levantan un servidor HTTP mock como upstream (no requieren el backend del bazar).

## Docker

Desde esta carpeta:

```bash
docker compose build gateway
docker compose up -d gateway
```

En Linux, si `host.docker.internal` no existe, definí `UPSTREAM_URL` apuntando al host o a la red de Docker que corresponda.

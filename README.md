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

### Cloud Run privado (gateway → bazaar-profiles)

El cliente móvil o web sigue enviando **Firebase** al gateway (`Authorization: Bearer <Firebase>`). El gateway valida ese token y, hacia **profiles** en Cloud Run con autenticación de invocador, envía **`Authorization: Bearer <Google ID token>`** obtenido con **ADC** de la service account del gateway (`google-auth-library`), sin usar `gcloud` en runtime.

Requisitos en GCP:

1. El servicio **bazaar-profiles** en Cloud Run debe exigir autenticación de invocador (no anónimo).
2. La **service account del runtime del gateway** (Cloud Run o GCE) necesita el rol **`roles/run.invoker`** sobre el servicio Cloud Run de profiles (o el proyecto/recurso que corresponda según cómo bindees IAM).
3. Los humanos **no** deberían tener `run.invoker` sobre profiles: el acceso de operadores pasa por el gateway o por flujos de break-glass explícitos.

Comandos `gcloud` típicos (sustituí proyecto, región, nombres de servicio y SA del gateway):

Para quitar invoker a humanos u otros miembros heredados, revisá la política y eliminá bindings innecesarios (ej. `user:` o `group:` con `run.invoker`).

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

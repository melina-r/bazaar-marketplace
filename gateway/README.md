# bazaar-gateway

API Gateway en **NestJS** para el TP grupal (bazar), ubicado en `tp_grupal/bazaar-gateway`. Está alineado en convenciones con el TP individual `2026-1C-IS-2`: Docker, CI, errores **RFC 7807** (`application/problem+json`), logging HTTP y tests E2E con Supertest.

Ver el enunciado completo del TP en [docs/enunciado.md](docs/enunciado.md).

## Qué hace

- **`GET /`** y **`GET /health`**: metadatos del gateway y comprobación de vida.
- **`/api/*`**: reverse proxy hacia `UPSTREAM_URL` (se quita el prefijo `/api` al reenviar).
- **Rate limiting** por IP (`@nestjs/throttler`), configurable por entorno.
- **Autenticación**: valida el Firebase ID token del cliente y lo reenvía como Google ID token (ADC) a cada servicio backend en Cloud Run, propagando los headers de identidad `X-User-ID`, `X-User-Profile-ID` y `X-User-Role`.
- **Enrutamiento por dominio**: controllers dedicados por servicio backend (`profiles`, `orders`, `products`, `carts`, `payments`, `reviews`, `wishlists`, `notifications`) y un `AdminModule` separado con guards de rol para los endpoints de administración.

## Épicas del enunciado cubiertas

El gateway es infraestructura transversal (punto único de entrada, autenticación, rate limiting, routing) — no implementa historias de usuario propias del [enunciado](docs/enunciado.md), pero es el componente que sostiene el flujo de autenticación de **todas** las épicas y centraliza los endpoints de la épica **Administración** detrás de guards de rol.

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

## Hooks (pre-commit)

El repo usa `pre-commit` para el hook de `commit-msg` (conventional commits vía [git-conventional-commits.yaml](git-conventional-commits.yaml)).

Si usás el **DevContainer**, no tenés que hacer nada: la feature de Python se instala sola y el `postCreateCommand` corre `pip install --user pre-commit && pre-commit install && pre-commit install --hook-type commit-msg` automáticamente.

Si trabajás **sin DevContainer**, instalalo a mano (requiere Python 3 + pip):

```bash
pip install pre-commit
pre-commit install
pre-commit install --hook-type commit-msg
```

## Docker

Desde esta carpeta:

```bash
docker compose build gateway
docker compose up -d gateway
```

En Linux, si `host.docker.internal` no existe, definí `UPSTREAM_URL` apuntando al host o a la red de Docker que corresponda.

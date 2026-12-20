---
estado: cerrado
plan: local-compose
nombre: Docker Compose local — Marketplace Bazaar completo
fecha_inicio: 2026-06-05
fecha_cierre: 2026-06-06
commits:
  - af28728  # DC.1 scaffold
  - 30129f7  # DC.2 init script + env template
  - d499dcd  # DC.3 docker-compose.local.yml (primera versión)
  - b32a564  # DC.4 start.sh + stop.sh
  - 8772d88  # DC.5 local-setup.md
  - 61756d8  # DC.6 devcontainer
  - f94c7e5  # compose completo con todos los servicios y env vars reales
  - 66d4843  # DC.7 MongoDB + rename db→postgres
---

# Plan local-compose — Docker Compose local para el Marketplace Bazaar

> **NOTA PARA EL AGENTE**: Este plan fue diseñado en el repo `bazaar-orders` y está pensado para
> ejecutarse en un **repo dedicado separado** (ej. `bazaar-local` o `bazaar-compose`). Todos los
> archivos referenciados son relativos a ese nuevo repo, no a `bazaar-orders`. La sección de
> "Contexto del sistema" incluye todo lo necesario para entender el marketplace sin acceder a ningún
> otro repo.

---

## Progreso

- [x] CP-DC.1 — Scaffold: estructura base del repo y `.gitignore`
- [x] CP-DC.2 — `docker/init-databases.sh` + `docker/.env.local.example`
- [x] CP-DC.3 — `docker/docker-compose.local.yml`
- [x] CP-DC.4 — `docker/start.sh` + `docker/stop.sh`
- [x] CP-DC.5 — `docs/local-setup.md`
- [x] CP-DC.6 — `.devcontainer/devcontainer.json`
- [x] CP-DC.7 — Agregar MongoDB al compose y actualizar servicios que lo usan

---

## Contexto del sistema (leer completo antes de ejecutar)

### ¿Qué es el Marketplace Bazaar?

Bazaar es un marketplace multi-vendor con arquitectura de microservicios desplegado en Google Cloud
Run. Los servicios se comunican vía HTTP entre sí; el tráfico de los clientes (mobile/backoffice)
entra por un API Gateway que valida tokens JWT de Firebase y propaga headers internos de identidad.

### Servicios del sistema

| Servicio    | Nombre de imagen      | Rol                                                                                                                    |
| ----------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| API Gateway | `bazaar-gateway`      | Valida JWT Firebase. Propaga `X-User-ID`, `X-User-Profile-ID`, `X-User-Role`. Enruta al microservicio correspondiente. |
| Perfiles    | `bazaar-profiles-api` | Identidad: mapea Firebase UID ↔ `profile_id`.                                                                          |
| Productos   | `bazaar-products-api` | Catálogo de productos y gestión de stock.                                                                              |
| Carrito     | `bazaar-cart-api`     | Carrito de compras del buyer.                                                                                          |
| Pagos       | `bazaar-payments-api` | Sesiones de pago con Stripe. Recibe webhooks de Stripe y los notifica a Órdenes.                                       |
| Órdenes     | `bazaar-orders-api`   | Orquestador del checkout y ciclo de vida post-venta. Llama a Productos, Carrito y Pagos.                               |

> **Servicios no incluidos en este compose**: Métricas y Notificaciones (fuera de alcance actual).

### Flujo de comunicación entre servicios

```
FRONT (mobile / backoffice)
        │
        ▼
  [bazaar-gateway]  ←── valida JWT, propaga headers
        │
        ├──► bazaar-profiles-api   (registro, perfil)
        ├──► bazaar-products-api   (catálogo)
        ├──► bazaar-cart-api       (carrito)
        ├──► bazaar-payments-api   (webhook Stripe → callback a Órdenes)
        └──► bazaar-orders-api     (checkout, historial)
                  │
                  ├──► bazaar-cart-api       GET  /carts/me          (lee carrito del buyer)
                  │                          DELETE /carts/me         (vacía tras CONFIRMED)
                  │
                  ├──► bazaar-products-api   POST /internal/products/stock-locks       (reserva stock)
                  │                          DELETE /internal/products/stock-locks/{id} (libera stock)
                  │
                  └──► bazaar-payments-api   POST /payments/checkout-session   (crea sesión Stripe)


        [bazaar-payments-api]
                  │
                  └──► bazaar-orders-api   POST /internal/orders/{id}/payment-callback
                                           (notifica resultado CONFIRMED | REJECTED)
```

**Puntos clave de la comunicación:**

- Los llamados entre servicios (`bazaar-X` → `bazaar-Y`) **no pasan por el gateway**. Van directo
  entre contenedores por la red interna de Docker.
- En producción (Cloud Run) esos llamados llevan un Google ID token en el header `Authorization`.
  **En local ese mecanismo se desactiva automáticamente** porque el servicio de Órdenes detecta
  si está corriendo en Cloud Run mirando la variable de entorno `K_SERVICE`. Si `K_SERVICE` no está
  definida, no intenta obtener tokens → los llamados salen sin `Authorization` → no hay que
  configurar nada especial para que funcione localmente.
- El único servicio que necesita saber la URL de Órdenes (además del gateway) es **Pagos**, porque
  Pagos llama de vuelta a Órdenes con el resultado del pago (`payment-callback`).

### Headers de identidad

El Gateway propaga tres headers que todos los servicios leen para saber quién es el usuario:

| Header              | Contenido                             |
| ------------------- | ------------------------------------- |
| `X-User-ID`         | Firebase UID                          |
| `X-User-Profile-ID` | `profile_id` del servicio de Perfiles |
| `X-User-Role`       | `customer` \| `admin`                 |

Sin el Gateway esos headers hay que pasarlos a mano en cada request. Por eso se incluye el Gateway
en el compose — así podés hacer requests normales con un JWT de Firebase y el Gateway se encarga
del resto.

### Dónde están las imágenes

Las imágenes se publican en **Google Artifact Registry** mediante un workflow de GitHub Actions
compartido en `github.com/2026-1c-grupo18/bazaar-gh-actions`. El workflow buildea y pushea
automáticamente al hacer merge a `main`. La URL de cada imagen sigue este patrón:

```
{REGION}-docker.pkg.dev/{GCP_PROJECT_ID}/{ARTIFACT_REPO}/{IMAGE_NAME}:{TAG}
```

- **TAG**: el nombre de la rama. Merge a `main` → tag `main`. Es el tag estable para usar
  localmente.
- **`REGION`, `GCP_PROJECT_ID`, `ARTIFACT_REPO`**: son secrets del workflow. Para obtenerlos,
  cualquier miembro del equipo con acceso al proyecto GCP puede correr:

  ```bash
  gcloud run services list --project=[PROJECT_ID] --format="table(name, image)"
  ```

  O revisar la sección `env:` del archivo
  `.github/workflows/deploy-cloud-run.yml` en cada repo de servicio.

### Base de datos

Cada microservicio tiene su propia base de datos (patrón "database per service"). Localmente se
usa un único contenedor de Postgres con múltiples databases — más liviano que un contenedor por
servicio, con el mismo nivel de aislamiento lógico.

Las credenciales locales son `is2` / `password` (sin valor en producción, solo para dev).

---

## Objetivo

Crear un repositorio con los archivos necesarios para levantar el marketplace Bazaar completo
localmente con un solo comando (`bash docker/start.sh`), usando imágenes del Google Artifact
Registry. El resultado debe:

1. Levantar todos los servicios en el orden correcto (DB → microservicios → gateway).
2. Conservar los datos de la DB entre reinicios (bind volume explícito).
3. Ser fácil de operar: un script para arrancar, uno para parar, y la opción de borrar datos.
4. Tener documentación suficiente para que cualquier integrante del equipo pueda usarlo sin
   necesitar contexto previo.

---

## Decisiones cerradas

| Decisión                                              | Resolución                                                                                                                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ¿Imágenes del registry o build local?                 | Todas del Artifact Registry (tag `main`). Se deja comentado en el compose cómo cambiar a build local para un servicio específico.                                                                             |
| ¿Incluir el Gateway?                                  | Sí. Valida JWT automáticamente y propaga headers. Sin él habría que pasar `X-User-ID`, `X-User-Profile-ID` y `X-User-Role` a mano en cada request.                                                            |
| ¿Un Postgres o uno por servicio?                      | Un solo contenedor Postgres con una DB por servicio. Más liviano, suficiente aislamiento para dev.                                                                                                            |
| ¿Named volumes o bind volumes?                        | Bind volume explícito (`docker/data/postgres/`). Más transparente: se ve dónde están los datos, se pueden borrar con `rm -rf`.                                                                                |
| ¿Healthchecks en el compose?                          | No. Cada imagen ya define su propio `HEALTHCHECK` en el Dockerfile. El compose usa `condition: service_healthy` en `depends_on` para esperar que cada servicio esté listo antes de arrancar sus dependientes. |
| ¿Variables repetidas (PG creds) en cada servicio?     | Se definen una vez en `.env.local` y el compose las referencia con `${VAR}`. Así hay un solo lugar donde cambiarlas.                                                                                          |
| ¿`service_started` o `service_healthy` en depends_on? | `service_healthy` — más seguro: espera que el servicio tenga su healthcheck en verde antes de arrancar el siguiente.                                                                                          |

---

## Fuera de alcance del plan

- Métricas y Notificaciones (servicios opcionales no implementados aún).
- Configuración de Stripe en local más allá de pasar las keys de test.
- Configuración de Firebase Emulator (se usa el proyecto Firebase real con tokens de test).
- Backoffice (frontend).
- Scripts de seed de datos.

---

## Checkpoints

---

### CP-DC.1 — Scaffold: estructura base del repo y `.gitignore`

**Estado:** completed

**Idea / Por qué**

Antes de escribir cualquier contenido hay que tener la estructura de carpetas clara y el
`.gitignore` correcto. El `.gitignore` es crítico: si se commitea `.env.local` (que contiene
credentials de Stripe y Firebase) o `docker/data/` (que puede pesar varios GB con los datos de
Postgres), el repo queda comprometido.

**Implementación**

Crear los siguientes directorios y archivos vacíos (o con contenido mínimo):

```
/                          ← raíz del repo nuevo
├── .gitignore
├── README.md              ← solo título y "ver docs/local-setup.md"
└── docker/
    ├── data/
    │   └── .gitkeep       ← para que git trackee la carpeta pero no su contenido
    └── docs/              ← o en la raíz; elegir convención del repo
```

**Contenido de `.gitignore`:**

```gitignore
# Secretos — nunca commitear
docker/.env.local

# Datos de Postgres — pueden pesar GB
docker/data/

# OS
.DS_Store
Thumbs.db

# Editor
.vscode/
.idea/
*.swp
*.swo
```

**Contenido de `README.md`:**

```markdown
# Bazaar Local

Entorno de desarrollo local para el marketplace Bazaar.

Ver [docs/local-setup.md](docs/local-setup.md) para instrucciones de setup.
```

**Verificación**

```bash
git status   # debe mostrar los archivos nuevos
git diff --cached   # .env.local NO debe aparecer (está en .gitignore)
```

**Mensaje del commit (propuesta)**

```
chore: scaffold folder structure and gitignore
```

---

### CP-DC.2 — Init script y variables de entorno

**Estado:** completed

**Idea / Por qué**

Estos dos archivos son los cimientos del compose:

- `init-databases.sh`: crea las bases de datos cuando Postgres arranca por primera vez. Sin este
  script el contenedor de Postgres arrancaría solo con la DB por defecto (`postgres`) y cada
  microservicio fallaría al intentar conectarse a su propia DB.
- `.env.local.example`: plantilla con todas las variables que hay que completar. Es el único
  archivo que se commitea (sin valores reales). Cada integrante lo copia a `.env.local` y lo
  completa con las credentials reales.

**Implementación**

**`docker/init-databases.sh`:**

```bash
#!/bin/bash
# Crea una base de datos separada para cada microservicio.
# Este script corre automáticamente cuando el contenedor de Postgres
# arranca por primera vez (antes de que existan datos en docker/data/postgres/).
# Si el directorio ya tiene datos, este script NO corre — Postgres lo skipea.
set -e

for db in orders_db products_db cart_db payments_db profiles_db; do
  # Crear la DB solo si no existe (idempotente)
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" -tc \
    "SELECT 1 FROM pg_database WHERE datname = '$db'" | grep -q 1 \
    || psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" -c "CREATE DATABASE $db;"
  echo "✓ DB '$db' lista."
done
```

> **Importante**: el script de init corre **solo** cuando `docker/data/postgres/` está vacío.
> Si ya existe data (de un arranque anterior) Postgres ignora el script de init. Para forzar
> una recreación limpia: `bash docker/stop.sh --reset-data` seguido de `bash docker/start.sh`.

**`docker/.env.local.example`:**

```dotenv
# =============================================================================
# Copiá este archivo a docker/.env.local y completá los valores marcados con *.
# docker/.env.local NO se commitea (está en .gitignore).
# =============================================================================

# ── Registry ──────────────────────────────────────────────────────────────────
# * URL base del Artifact Registry SIN nombre de imagen ni tag.
#   Formato: {REGION}-docker.pkg.dev/{GCP_PROJECT_ID}/{ARTIFACT_REPO}
#   Cómo obtenerlo: cualquier miembro con acceso al proyecto GCP puede correr:
#     gcloud run services list --project=[PROJECT_ID] --format="table(name, image)"
#   y leer la URL hasta el penúltimo segmento (antes del nombre de la imagen).
REGISTRY_BASE=REGION-docker.pkg.dev/PROJECT_ID/ARTIFACT_REPO

# Tag de las imágenes a usar. "main" = última imagen mergeada a main.
# Cambiar a un SHA específico para fijar una versión: TAG=abc1234
TAG=main

# ── Base de datos (compartida entre todos los servicios) ──────────────────────
# Estas credenciales solo tienen sentido en desarrollo local.
PG_HOST=db
PG_PORT=5432
PG_USER=is2
PG_PASSWORD=password

# ── Firebase (para el Gateway) ────────────────────────────────────────────────
# * ID del proyecto Firebase. Lo encontrás en la consola de Firebase > Configuración.
FIREBASE_PROJECT_ID=

# ── Stripe (para el servicio de Pagos) ───────────────────────────────────────
# * Usar las keys de TEST (sk_test_... / whsec_...), nunca las de producción.
#   Las encontrás en dashboard.stripe.com > Developers > API keys (modo Test).
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

**Verificación**

```bash
# El archivo de ejemplo debe existir y estar commiteado
git show docker/.env.local.example

# El archivo real NO debe existir aún (o si existe, NO debe estar trackeado)
git ls-files docker/.env.local   # debe devolver vacío
```

**Mensaje del commit (propuesta)**

```
chore: add Postgres init script and env template
```

---

### CP-DC.3 — `docker/docker-compose.local.yml`

**Estado:** completed

**Idea / Por qué**

El archivo principal. Define todos los servicios, su orden de arranque, puertos y variables de
entorno. El orden de `depends_on` es importante: la DB tiene que estar healthy antes que los
microservicios, y los microservicios tienen que estar healthy antes que el Gateway.

**Diseño del arrange**

```
db (healthy)
  └─► bazaar-profiles-api (healthy)
  └─► bazaar-products-api (healthy)
  └─► bazaar-cart-api     (healthy)
  └─► bazaar-payments-api (healthy)
  └─► bazaar-orders-api   (healthy)
            └─► bazaar-gateway
```

Los 5 microservicios pueden arrancar en paralelo (solo dependen de la DB). El Gateway arranca
último, cuando todos los microservicios ya están listos.

**Implementación**

**`docker/docker-compose.local.yml`:**

```yaml
# =============================================================================
# Docker Compose — Marketplace Bazaar (entorno local)
#
# Uso:
#   bash docker/start.sh          → arranca todo
#   bash docker/stop.sh           → para y elimina contenedores
#   bash docker/stop.sh --reset-data → para + borra datos de la DB
#
# Las variables ${VAR} se leen del archivo docker/.env.local.
# Copiá docker/.env.local.example a docker/.env.local antes de usar.
# =============================================================================
name: bazaar-local

services:
  # ── Base de datos ────────────────────────────────────────────────────────────
  # Un solo Postgres con una base de datos por microservicio.
  # Las DBs se crean en el primer arranque mediante init-databases.sh.
  # Si docker/data/postgres/ ya existe, el init script se saltea (Postgres lo ignora).
  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${PG_USER}
      POSTGRES_PASSWORD: ${PG_PASSWORD}
      POSTGRES_DB: postgres # DB por defecto requerida por la imagen oficial
    volumes:
      - ./init-databases.sh:/docker-entrypoint-initdb.d/init-databases.sh
      - ./data/postgres:/var/lib/postgresql/data # bind volume: los datos quedan en docker/data/postgres/
    ports:
      - "5432:5432" # accesible desde el host: psql -h localhost -U is2 -d orders_db
    # El healthcheck lo define la imagen oficial de postgres:16 internamente.
    # Los servicios que dependen de db usan condition: service_healthy.

  # ── Perfiles ─────────────────────────────────────────────────────────────────
  # Gestiona identidad de usuarios: mapea Firebase UID ↔ profile_id.
  # profile_id es el identificador que todos los demás servicios usan para referirse a un usuario.
  bazaar-profiles-api:
    image: ${REGISTRY_BASE}/bazaar-profiles-api:${TAG}
    # Para usar un build local en vez del registry (útil si estás trabajando en este servicio):
    #   build:
    #     context: /ruta/al/repo/bazaar-profiles
    #     dockerfile: Dockerfile
    restart: unless-stopped
    environment:
      PORT: 8080
      PG_HOST: ${PG_HOST}
      PG_PORT: ${PG_PORT}
      PG_USER: ${PG_USER}
      PG_PASSWORD: ${PG_PASSWORD}
      PG_DB: profiles_db
      # TODO: completar con otras variables que requiera el servicio de Perfiles.
      # Pedirle al equipo de Perfiles su .env.example.
    ports:
      - "8005:8080"
    depends_on:
      db:
        condition: service_healthy

  # ── Productos ─────────────────────────────────────────────────────────────────
  # Catálogo de productos y gestión de stock.
  # Órdenes lo llama directamente (sin gateway) para lock/release de stock.
  bazaar-products-api:
    image: ${REGISTRY_BASE}/bazaar-products-api:${TAG}
    restart: unless-stopped
    environment:
      PORT: 8080
      PG_HOST: ${PG_HOST}
      PG_PORT: ${PG_PORT}
      PG_USER: ${PG_USER}
      PG_PASSWORD: ${PG_PASSWORD}
      PG_DB: products_db
      # TODO: completar con otras variables que requiera el servicio de Productos.
    ports:
      - "8002:8080"
    depends_on:
      db:
        condition: service_healthy

  # ── Carrito ───────────────────────────────────────────────────────────────────
  # Carrito de compras del buyer.
  # Órdenes lo llama directamente (sin gateway) para leer el carrito y vaciarlo post-pago.
  bazaar-cart-api:
    image: ${REGISTRY_BASE}/bazaar-cart-api:${TAG}
    restart: unless-stopped
    environment:
      PORT: 8080
      # TODO: completar con las variables que requiera el servicio de Carrito.
      # Pedirle al equipo de Carrito su .env.example.
    ports:
      - "8003:8080"
    depends_on:
      db:
        condition: service_healthy

  # ── Pagos ─────────────────────────────────────────────────────────────────────
  # Crea sesiones de pago con Stripe. Recibe webhooks de Stripe y los reenvía a Órdenes.
  #
  # ⚠ IMPORTANTE: Pagos llama de vuelta a Órdenes con el resultado del pago:
  #   POST http://bazaar-orders-api:8080/internal/orders/{id}/payment-callback
  # → Por eso necesita ORDERS_SERVICE_URL. Confirmar con el equipo de Pagos el nombre exacto
  #   de esa variable en su configuración.
  bazaar-payments-api:
    image: ${REGISTRY_BASE}/bazaar-payments-api:${TAG}
    restart: unless-stopped
    environment:
      PORT: 8080
      ORDERS_SERVICE_URL: http://bazaar-orders-api:8080 # ← confirmar nombre con equipo Pagos
      STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY}
      STRIPE_WEBHOOK_SECRET: ${STRIPE_WEBHOOK_SECRET}
      # TODO: completar con otras variables que requiera el servicio de Pagos.
    ports:
      - "8004:8080"
    depends_on:
      db:
        condition: service_healthy

  # ── Órdenes ───────────────────────────────────────────────────────────────────
  # Orquestador del checkout y ciclo de vida post-venta.
  # Llama a Productos (stock), Carrito (lectura/vaciado) y Pagos (sesión de cobro).
  # Tiene un job interno (TTL) que cancela órdenes PENDING abandonadas cada 60 segundos.
  #
  # ⚠ NO definir K_SERVICE: ese env var indica que el servicio está corriendo en Cloud Run
  #   y activa la autenticación con Google ID tokens. Sin él, los llamados entre servicios
  #   salen sin Authorization header — correcto para desarrollo local.
  bazaar-orders-api:
    image: ${REGISTRY_BASE}/bazaar-orders-api:${TAG}
    # Para usar un build local (útil si estás modificando el servicio de Órdenes):
    #   build:
    #     context: /ruta/al/repo/bazaar-orders
    #     dockerfile: Dockerfile
    restart: unless-stopped
    environment:
      HOST: 0.0.0.0
      PORT: 8080
      ENVIRONMENT: development
      PG_USER: ${PG_USER}
      PG_PASSWORD: ${PG_PASSWORD}
      PG_HOST: ${PG_HOST}
      PG_PORT: ${PG_PORT}
      PG_DB: orders_db
      # URLs de servicios internos — usan los nombres de los servicios de este compose
      PRODUCTS_SERVICE_URL: http://bazaar-products-api:8080
      PRODUCTS_SERVICE_TIMEOUT_SECONDS: "5.0"
      CART_SERVICE_URL: http://bazaar-cart-api:8080
      CART_SERVICE_TIMEOUT_SECONDS: "5.0"
      PAYMENTS_SERVICE_URL: http://bazaar-payments-api:8080
      PAYMENTS_SERVICE_TIMEOUT_SECONDS: "5.0"
      PROFILES_SERVICE_URL: http://bazaar-profiles-api:8080
      PROFILES_SERVICE_TIMEOUT_SECONDS: "5.0"
      # TTL job: cancela órdenes PENDING abandonadas
      TTL_PENDING_SECONDS: "900" # 900 = 15 minutos
      PURGE_INTERVAL_SECONDS: "60" # chequear cada 60 segundos
    ports:
      - "8001:8080"
    depends_on:
      db:
        condition: service_healthy
      bazaar-products-api:
        condition: service_healthy
      bazaar-cart-api:
        condition: service_healthy
      bazaar-payments-api:
        condition: service_healthy
      bazaar-profiles-api:
        condition: service_healthy

  # ── API Gateway ───────────────────────────────────────────────────────────────
  # Punto de entrada único para el FRONT (mobile, backoffice).
  # Valida el JWT de Firebase del header Authorization, extrae el Firebase UID,
  # consulta Perfiles para obtener el profile_id, y propaga los tres headers internos:
  #   X-User-ID: <firebase_uid>
  #   X-User-Profile-ID: <profile_id>
  #   X-User-Role: customer | admin
  # Sin estos headers, los microservicios no saben quién es el usuario.
  #
  # Si hacés requests directos al puerto 8001 (Órdenes) sin pasar por el gateway,
  # tenés que poner esos tres headers a mano.
  bazaar-gateway:
    image: ${REGISTRY_BASE}/bazaar-gateway:${TAG}
    restart: unless-stopped
    environment:
      PORT: 8080
      # URLs de microservicios — el gateway los enruta por path
      ORDERS_SERVICE_URL: http://bazaar-orders-api:8080
      PRODUCTS_SERVICE_URL: http://bazaar-products-api:8080
      CART_SERVICE_URL: http://bazaar-cart-api:8080
      PAYMENTS_SERVICE_URL: http://bazaar-payments-api:8080
      PROFILES_SERVICE_URL: http://bazaar-profiles-api:8080
      # Firebase: necesario para validar JWTs
      FIREBASE_PROJECT_ID: ${FIREBASE_PROJECT_ID}
      # TODO: completar con otras variables que requiera el Gateway.
      # Pedirle al equipo de Gateway su .env.example.
    ports:
      - "8000:8080" # ← entrada pública del sistema local
    depends_on:
      bazaar-orders-api:
        condition: service_healthy
      bazaar-products-api:
        condition: service_healthy
      bazaar-cart-api:
        condition: service_healthy
      bazaar-payments-api:
        condition: service_healthy
      bazaar-profiles-api:
        condition: service_healthy
```

**Puertos locales expuestos**

| Puerto host | Servicio  | Cuándo acceder directamente                 |
| ----------- | --------- | ------------------------------------------- |
| 8000        | Gateway   | Requests con JWT de Firebase (flujo normal) |
| 8001        | Órdenes   | Debug directo (pasar headers a mano)        |
| 8002        | Productos | Debug directo                               |
| 8003        | Carrito   | Debug directo                               |
| 8004        | Pagos     | Debug directo                               |
| 8005        | Perfiles  | Debug directo                               |
| 5432        | Postgres  | Acceso directo a la DB con psql             |

**Verificación**

No hay tests automatizados para el compose en sí. La verificación es ejecutar los pasos de
`docker/start.sh` (CP-DC.4) y confirmar que todos los contenedores quedan en estado `healthy`.

**Mensaje del commit (propuesta)**

```
chore: add docker-compose.local.yml for full local stack
```

---

### CP-DC.4 — `docker/start.sh` y `docker/stop.sh`

**Estado:** completed

**Idea / Por qué**

En vez de que cada uno tenga que recordar el comando de docker compose con sus flags, rutas de
archivo y env file, los scripts encapsulan todo. También `start.sh` se encarga de la autenticación
con el Artifact Registry de Google, que es necesaria para bajar las imágenes y que muchos
integrantes no habrán configurado nunca.

**Implementación**

**`docker/start.sh`:**

```bash
#!/bin/bash
# =============================================================================
# start.sh — Levanta el marketplace Bazaar localmente
#
# Pre-requisitos (solo la primera vez):
#   1. Instalar gcloud CLI: https://cloud.google.com/sdk/docs/install
#   2. Autenticarse: gcloud auth login
#   3. Completar docker/.env.local (copiar desde docker/.env.local.example)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env.local"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.local.yml"

# ── Validaciones previas ──────────────────────────────────────────────────────

if [ ! -f "$ENV_FILE" ]; then
  echo ""
  echo "❌  No existe docker/.env.local."
  echo "    Copiá el template y completá los valores:"
  echo "    cp docker/.env.local.example docker/.env.local"
  echo ""
  exit 1
fi

if ! command -v gcloud &> /dev/null; then
  echo ""
  echo "❌  gcloud CLI no está instalado."
  echo "    Instalarlo desde: https://cloud.google.com/sdk/docs/install"
  echo ""
  exit 1
fi

if ! command -v docker &> /dev/null; then
  echo ""
  echo "❌  Docker no está instalado o no está corriendo."
  echo "    Instalarlo desde: https://docs.docker.com/get-docker/"
  echo ""
  exit 1
fi

# ── Leer variables necesarias del .env.local ──────────────────────────────────

REGISTRY_BASE=$(grep "^REGISTRY_BASE=" "$ENV_FILE" | cut -d= -f2)
TAG=$(grep "^TAG=" "$ENV_FILE" | cut -d= -f2)

if [ -z "$REGISTRY_BASE" ] || [ "$REGISTRY_BASE" = "REGION-docker.pkg.dev/PROJECT_ID/ARTIFACT_REPO" ]; then
  echo ""
  echo "❌  REGISTRY_BASE no está configurado en docker/.env.local."
  echo "    Completá el valor con la URL del Artifact Registry."
  echo "    Ejemplo: us-central1-docker.pkg.dev/mi-proyecto/bazaar"
  echo ""
  exit 1
fi

# Extraer la región del registry (primer segmento de REGISTRY_BASE)
# Ejemplo: "us-central1-docker.pkg.dev/..." → "us-central1-docker.pkg.dev"
REGISTRY_HOST=$(echo "$REGISTRY_BASE" | cut -d/ -f1)

# ── Autenticación con Google Artifact Registry ────────────────────────────────

echo ""
echo "→ Configurando autenticación con $REGISTRY_HOST..."
echo "  (Si te pide login, se va a abrir el browser)"
gcloud auth configure-docker "$REGISTRY_HOST" --quiet
echo "  ✓ Autenticación configurada."

# ── Bajar imágenes del registry ───────────────────────────────────────────────

echo ""
echo "→ Bajando imágenes (tag: $TAG)..."
echo "  Esto puede tardar varios minutos la primera vez."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" pull
echo "  ✓ Imágenes listas."

# ── Levantar servicios ────────────────────────────────────────────────────────

echo ""
echo "→ Levantando servicios..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d
echo ""
echo "✓ Bazaar local levantado."
echo ""
echo "  Gateway (con auth):  http://localhost:8000"
echo "  Órdenes (directo):   http://localhost:8001"
echo "  Productos (directo): http://localhost:8002"
echo "  Carrito (directo):   http://localhost:8003"
echo "  Pagos (directo):     http://localhost:8004"
echo "  Perfiles (directo):  http://localhost:8005"
echo "  Postgres:            localhost:5432  (user: is2, pass: password)"
echo ""
echo "  Para ver logs en tiempo real:"
echo "    docker compose -f docker/docker-compose.local.yml logs -f"
echo "  Para ver logs de un servicio específico:"
echo "    docker compose -f docker/docker-compose.local.yml logs -f bazaar-orders-api"
echo ""
```

**`docker/stop.sh`:**

```bash
#!/bin/bash
# =============================================================================
# stop.sh — Para el marketplace Bazaar local
#
# Uso:
#   bash docker/stop.sh               → para y elimina contenedores (datos se conservan)
#   bash docker/stop.sh --reset-data  → para + borra datos de la DB (próximo arranque recrea todo)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env.local"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.local.yml"

RESET_DATA=false
for arg in "$@"; do
  [ "$arg" = "--reset-data" ] && RESET_DATA=true
done

echo ""
echo "→ Deteniendo y eliminando contenedores..."
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" down
echo "  ✓ Contenedores eliminados."

if [ "$RESET_DATA" = true ]; then
  echo ""
  echo "→ Eliminando datos de la base de datos (docker/data/postgres/)..."
  rm -rf "$SCRIPT_DIR/data/postgres"
  echo "  ✓ Datos eliminados."
  echo ""
  echo "  La próxima vez que corras start.sh la DB se recreará desde cero."
else
  echo ""
  echo "  Los datos de la DB se conservaron en docker/data/postgres/."
  echo "  Para arrancar con una DB limpia la próxima vez:"
  echo "    bash docker/stop.sh --reset-data"
fi

echo ""
```

**Hacer ejecutables los scripts:**

```bash
chmod +x docker/start.sh docker/stop.sh
```

> **Nota sobre `docker compose down`**: el comando elimina los contenedores y las redes creadas
> por el compose, pero **no** elimina los bind volumes (la carpeta `docker/data/postgres/`). Eso
> es intencional: los datos de la DB persisten entre reinicios. Para borrarlos también, usar
> `--reset-data`.

**Verificación**

```bash
# Levantar
bash docker/start.sh

# Esperar ~30 segundos a que los servicios arranquen, luego verificar:
curl http://localhost:8001/livez          # → {"status":"alive"}  (Órdenes)
psql -h localhost -U is2 -c "\l"         # → lista de DBs: orders_db, products_db, etc.
docker ps --format "table {{.Names}}\t{{.Status}}"   # → todos los contenedores en "Up ... (healthy)"

# Parar
bash docker/stop.sh
```

**Mensaje del commit (propuesta)**

```
chore: add start.sh and stop.sh scripts for local stack management
```

---

### CP-DC.5 — `docs/local-setup.md`

**Estado:** completed

**Idea / Por qué**

El documento de referencia para cualquier integrante del equipo que nunca usó el repo. Tiene que
ser autocontenido: no asumir que el lector tiene contexto del sistema. Incluye pre-requisitos,
primer setup paso a paso, y los comandos más comunes del día a día.

**Implementación**

Crear `docs/local-setup.md` con el siguiente contenido:

````markdown
# Setup local — Marketplace Bazaar

Esta guía explica cómo levantar todos los microservicios del marketplace en tu máquina local
usando Docker.

## Pre-requisitos

### Obligatorios

- **Docker Desktop** (Mac/Windows) o **Docker Engine + Compose plugin** (Linux)
  - Verificar: `docker --version` y `docker compose version`
  - Descargar: https://docs.docker.com/get-docker/

- **gcloud CLI** (Google Cloud SDK)
  - Verificar: `gcloud --version`
  - Instalar: https://cloud.google.com/sdk/docs/install

- Acceso al **proyecto de GCP** del equipo (para bajar las imágenes del registry)

### Opcionales

- `psql` — para conectarse directamente a la base de datos
  - Mac: `brew install libpq && brew link --force libpq`
  - Ubuntu/Debian: `sudo apt install postgresql-client`

---

## Primer setup (solo la primera vez)

### 1. Autenticarse con Google Cloud

```bash
gcloud auth login
```

Se va a abrir el browser para autenticarse con tu cuenta de Google del equipo. Solo hay que
hacerlo una vez (las credenciales quedan guardadas).

### 2. Copiar y completar el archivo de configuración

```bash
cp docker/.env.local.example docker/.env.local
```

Abrir `docker/.env.local` y completar los valores marcados con `*` en el ejemplo:

| Variable                | Dónde encontrarla                                                              |
| ----------------------- | ------------------------------------------------------------------------------ |
| `REGISTRY_BASE`         | Pedirle a alguien del equipo que ya lo tenga, o ver `gcloud run services list` |
| `FIREBASE_PROJECT_ID`   | Consola de Firebase > ⚙ Configuración del proyecto                             |
| `STRIPE_SECRET_KEY`     | dashboard.stripe.com > Developers > API keys (modo Test → `sk_test_...`)       |
| `STRIPE_WEBHOOK_SECRET` | dashboard.stripe.com > Developers > Webhooks (modo Test → `whsec_...`)         |

> ⚠ Usar siempre las keys de **TEST** de Stripe, nunca las de producción.

---

## Uso diario

### Levantar el sistema

```bash
bash docker/start.sh
```

La primera vez va a tardar varios minutos descargando las imágenes. Las siguientes veces es
más rápido porque las imágenes quedan cacheadas.

### Verificar que todo esté andando

```bash
# Health check de Órdenes
curl http://localhost:8001/livez

# Ver todos los contenedores y su estado
docker ps --format "table {{.Names}}\t{{.Status}}"
```

Todos los servicios deberían aparecer como `Up ... (healthy)`.

### Parar el sistema

```bash
bash docker/stop.sh
```

Los datos de la base de datos **se conservan** entre reinicios. Para borrar todos los datos y
empezar desde cero:

```bash
bash docker/stop.sh --reset-data
```

### Ver logs

```bash
# Logs de todos los servicios en tiempo real
docker compose -f docker/docker-compose.local.yml logs -f

# Logs de un servicio específico
docker compose -f docker/docker-compose.local.yml logs -f bazaar-orders-api
docker compose -f docker/docker-compose.local.yml logs -f bazaar-gateway
```

### Conectarse a la base de datos

```bash
# Listar bases de datos
psql -h localhost -U is2 -c "\l"

# Conectarse a la DB de Órdenes
psql -h localhost -U is2 -d orders_db

# La password es: password
```

---

## Puertos locales

| Puerto   | Servicio    | Descripción                                                               |
| -------- | ----------- | ------------------------------------------------------------------------- |
| **8000** | API Gateway | Entrada principal. Requiere JWT de Firebase en el header `Authorization`. |
| 8001     | Órdenes     | Acceso directo (sin auth del gateway).                                    |
| 8002     | Productos   | Acceso directo.                                                           |
| 8003     | Carrito     | Acceso directo.                                                           |
| 8004     | Pagos       | Acceso directo.                                                           |
| 8005     | Perfiles    | Acceso directo.                                                           |
| 5432     | Postgres    | Base de datos.                                                            |

### Hacer requests al Gateway (flujo normal)

El Gateway requiere un JWT de Firebase válido. Para obtener uno en modo test:

1. Ir a la consola del proyecto Firebase > Authentication > Users
2. Copiar el UID de un usuario de test
3. Usar el Firebase Admin SDK o la API REST de Firebase para generar un custom token

Alternativamente, hacer requests directos a los servicios (ej. puerto 8001 para Órdenes)
pasando los headers de identidad a mano:

```bash
curl http://localhost:8001/orders/me \
  -H "X-User-ID: firebase-uid-del-usuario" \
  -H "X-User-Profile-ID: profile-id-del-usuario" \
  -H "X-User-Role: customer"
```

---

## Desarrollar un servicio con build local

Por defecto, todos los servicios se bajan del Artifact Registry. Si estás trabajando en un
servicio y querés probar tus cambios localmente sin pushear al registry:

1. Abrir `docker/docker-compose.local.yml`
2. En el servicio que modificaste, reemplazar `image:` por `build:`:

```yaml
# Antes:
bazaar-orders-api:
  image: ${REGISTRY_BASE}/bazaar-orders-api:${TAG}

# Después:
bazaar-orders-api:
  build:
    context: /ruta/al/repo/bazaar-orders
    dockerfile: Dockerfile
```

3. Reconstruir y levantar:

```bash
docker compose --env-file docker/.env.local \
               -f docker/docker-compose.local.yml \
               build --no-cache bazaar-orders-api

bash docker/start.sh
```

---

## Actualizar las imágenes

Si se mergearon cambios a `main` en algún servicio y querés bajar la versión actualizada:

```bash
# Parar el sistema
bash docker/stop.sh

# start.sh ya hace pull automáticamente antes de levantar
bash docker/start.sh
```

Para forzar que Docker ignore el caché local y baje todo de nuevo:

```bash
docker compose --env-file docker/.env.local \
               -f docker/docker-compose.local.yml \
               pull --no-cache
bash docker/start.sh
```

---

## Troubleshooting

### "Error response from daemon: pull access denied"

El registry de GCP requiere autenticación. Correr:

```bash
REGISTRY_HOST=$(grep REGISTRY_BASE docker/.env.local | cut -d= -f2 | cut -d/ -f1)
gcloud auth configure-docker "$REGISTRY_HOST" --quiet
```

### Un servicio queda en "unhealthy"

Ver los logs para ver el error:

```bash
docker compose -f docker/docker-compose.local.yml logs bazaar-NOMBRE-api
```

Causas comunes:

- `docker/.env.local` tiene valores incorrectos o vacíos
- La DB no terminó de inicializarse (esperar unos segundos y volver a correr `start.sh`)
- La imagen para el tag `main` no existe en el registry (verificar que hay merges recientes a main)

### "La DB no tiene los datos que esperaba"

Verificar si corriste `stop.sh --reset-data` en algún momento. Si es así, la DB se borró y
habría que recrear los datos.

### "El init-databases.sh no creó las bases de datos"

El script de init corre **solo** cuando `docker/data/postgres/` está vacío. Si la carpeta ya
existía (de un arranque anterior), el script se saltea. Para forzar la recreación:

```bash
bash docker/stop.sh --reset-data
bash docker/start.sh
```
````

**Verificación**

```bash
# El archivo debe existir y estar commiteado
git show docs/local-setup.md | head -20
```

**Mensaje del commit (propuesta)**

```
docs: add local setup guide
```

---

### CP-DC.6 — `.devcontainer/devcontainer.json`

**Estado:** completed

**Idea / Por qué**

Permite trabajar sin instalar `gcloud` ni ninguna otra herramienta en la máquina local.
El devcontainer provee `gcloud` y el Docker CLI dentro de un container; el Docker CLI habla
con el daemon del host (patrón "Docker outside of Docker"), así que `bash docker/start.sh`
levanta los servicios en el host como si se corriera desde afuera.

Las credenciales de `gcloud` se persisten en `~/.config/gcloud` del host vía bind mount,
por lo que sobreviven reconstrucciones del devcontainer.

**Requisitos para el developer (sin cambios en el repo una vez creado el devcontainer)**

El developer solo necesita que su cuenta de Google esté agregada al proyecto GCP con el
rol `Artifact Registry Reader` (lo hace el admin una vez). No se requiere service account
ni credenciales adicionales.

**Flujo de primer setup**

1. Abrir el repo en VS Code → "Reopen in Container" (requiere la extensión Dev Containers)
2. Una sola vez: `gcloud auth login` (abre browser en el host)
3. De ahí en adelante: `bash docker/start.sh` funciona sin cambios

**Implementación**

Crear `.devcontainer/devcontainer.json`:

```json
{
  "name": "Bazaar Local Dev",
  "image": "mcr.microsoft.com/devcontainers/base:ubuntu-22.04",
  "workspaceMount": "source=${localWorkspaceFolder},target=${localWorkspaceFolder},type=bind",
  "workspaceFolder": "${localWorkspaceFolder}",
  "features": {
    "ghcr.io/devcontainers/features/docker-outside-of-docker:1": {},
    "ghcr.io/devcontainers/features/google-cloud-cli:1": {}
  },
  "mounts": [
    {
      "source": "${localEnv:HOME}/.config/gcloud",
      "target": "${localEnv:HOME}/.config/gcloud",
      "type": "bind"
    }
  ]
}
```

> **Por qué `workspaceMount` con el mismo path en ambos lados**: el Docker CLI dentro del
> devcontainer habla con el daemon del host. Cuando el compose resuelve los bind mounts
> (`./data/postgres`), el path lo interpreta el daemon del host. Si el workspace estuviera
> montado en `/workspaces/bazaar-compose` (default de VS Code), el daemon recibiría ese path
> y fallaría porque no existe en el host. Con `target=${localWorkspaceFolder}` el path es
> idéntico en ambos lados y los bind mounts del compose funcionan igual dentro o fuera del
> devcontainer. Lo mismo aplica al mount de gcloud: se guarda en el path real del host para
> que persista entre reconstrucciones del container.

**Mensaje del commit (propuesta)**

```
chore: add devcontainer with gcloud and docker-outside-of-docker
```

---

### CP-DC.7 — Agregar MongoDB al compose y actualizar servicios que lo usan

**Estado:** completed

**Idea / Por qué**

`bazaar-carts` (y posiblemente otros servicios) usan MongoDB en lugar de Postgres.
El compose actual no tiene contenedor de Mongo. Los servicios que usen Mongo configuran
su `MONGO_URI` apuntando al hostname `db` (igual que Postgres en dev aislado) — en el
compose hay que overridear ese hostname para que apunte al contenedor de Mongo, sin
tocar el de Postgres.

**Decisiones a cerrar antes de implementar**

- Confirmar qué otros servicios además de `bazaar-carts` usan MongoDB
- Confirmar si algún servicio usa ambas DBs (Postgres + Mongo)
- Definir si las credenciales de Mongo van a `.env.local` o hardcodeadas (como Postgres local)

**Implementación (borrador)**

1. Agregar servicio `mongo` al compose:
   ```yaml
   mongo:
     image: mongo:7
     restart: unless-stopped
     environment:
       MONGO_INITDB_ROOT_USERNAME: ${MONGO_USER}
       MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
     volumes:
       - type: bind
         source: ./data/mongo
         target: /data/db
     ports:
       - "27017:27017"
   ```
2. Agregar `./data/mongo` al `.gitignore` y un `.gitkeep`
3. Agregar `MONGO_USER` y `MONGO_PASSWORD` al `.env.local.example`
4. En cada servicio que use Mongo, overridear `MONGO_URI` con el hostname `mongo`
5. Actualizar `depends_on` de los servicios que usen Mongo para esperar a `mongo`

**Mensaje del commit (propuesta)**

```
chore: add MongoDB service and update dependent services
```

---

## Definition of Done del plan

- `bash docker/start.sh` levanta todos los servicios sin errores.
- `docker ps` muestra todos los contenedores en estado `healthy`.
- `curl http://localhost:8001/livez` devuelve `{"status":"alive"}`.
- `psql -h localhost -U is2 -c "\l"` lista `orders_db`, `products_db`, `payments_db`, `profiles_db`, `reviews_db`, `wishlists_db`.
- `bash docker/stop.sh` para todo limpiamente.
- `bash docker/stop.sh --reset-data` borra los datos y el próximo `start.sh` recrea las DBs desde cero.
- `docker/.env.local` no está commiteado (`.gitignore` lo excluye).
- `docker/data/` no está commiteado (`.gitignore` lo excluye).
- `docs/local-setup.md` está commiteado y tiene instrucciones comprensibles sin contexto previo.

---

## Pendientes a coordinar con los otros equipos

Antes de poder completar y verificar el compose, hay que obtener esta información de cada equipo:

| Información                                                                       | Equipo                             | Estado       |
| --------------------------------------------------------------------------------- | ---------------------------------- | ------------ |
| `REGISTRY_BASE` (REGION, PROJECT_ID, ARTIFACT_REPO)                               | Cualquier miembro con acceso a GCP | ✅ conocido (no commiteado, va en `.env.local`) |
| Nombre exacto de las imágenes (ej. `bazaar-gateway`, sin `-api`)                  | —                                  | ✅ confirmado via URLs de registry              |
| Variables de entorno completas de Carrito                                         | Carrito                            | ✅ completo (MongoDB — pendiente CP-DC.7)       |
| Variables de entorno completas de Pagos                                           | Pagos                              | ✅ completo                                     |
| Variables de entorno completas de Gateway                                         | Gateway                            | ✅ completo                                     |
| Nombre de la variable en Pagos que apunta a la URL de Órdenes                    | Pagos                              | ✅ es `ORDERS_SERVICE_BASE_URL`                 |
| Variables de entorno de Perfiles y Productos                                      | Perfiles / Productos               | ✅ completo (ambos usan AWS S3)                 |
| Variables de entorno de Reviews y Wishlists (servicios no estaban en el plan)    | Reviews / Wishlists                | ✅ completo                                     |
| Credenciales AWS S3 (Profiles y Products)                                         | Infra / equipo AWS                 | ⬜ pendiente — van en `.env.local`              |
| Archivo JSON Firebase Admin SDK (Gateway)                                         | Firebase / equipo infra            | ⬜ pendiente — va en path local (`FIREBASE_CREDENTIALS_PATH`) |

---

## Resumen de commits

| CP   | Tipo  | Mensaje                                                              | Hash |
| ---- | ----- | -------------------------------------------------------------------- | ---- |
| DC.1 | chore | `chore: scaffold folder structure and gitignore`                     | af28728 |
| DC.2 | chore | `chore: add Postgres init script and env template`                   | 30129f7 |
| DC.3 | chore | `chore: add docker-compose.local.yml for full local stack`           | d499dcd |
| DC.4 | chore | `chore: add start.sh and stop.sh scripts for local stack management` | b32a564 |
| DC.5 | docs  | `docs: add local setup guide`                                        | 8772d88 |
| DC.6 | chore | `chore: add devcontainer with gcloud and docker-outside-of-docker`   | 61756d8 |
| —    | chore | `chore: complete compose with all services and env vars`             | f94c7e5 |
| DC.7 | chore | `chore: add MongoDB service and update dependent services`           | 66d4843 |

## Notas de ejecución

- Las variables de entorno de cada servicio (Cart, Payments, Gateway, etc.) tienen placeholders
  `# TODO` en el compose. Completarlas a medida que se coordina con cada equipo.
- Si algún servicio tiene un nombre de imagen diferente al asumido (ej. `bazaar-api-gateway` en
  vez de `bazaar-gateway`), actualizar el campo `image:` y el nombre del servicio en el compose.
- El `healthcheck` de la imagen oficial de `postgres:16` usa `pg_isready`, que retorna `healthy`
  cuando Postgres acepta conexiones — no necesariamente cuando el init script ya terminó. Si
  los servicios fallan al arrancar por "database does not exist", agregar un `sleep 2` o un
  segundo healthcheck más específico al contenedor `db`.

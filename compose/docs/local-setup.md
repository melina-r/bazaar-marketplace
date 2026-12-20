# Setup local — Marketplace Bazaar

Esta guía explica cómo levantar todos los microservicios del marketplace en tu máquina local
usando Docker.

## Pre-requisitos

### Obligatorios

- **Docker Desktop** (Mac/Windows) o **Docker Engine + Compose plugin** (Linux)
  - Verificar: `docker --version` y `docker compose version`
  - Descargar: https://docs.docker.com/get-docker/

- Acceso al **proyecto de GCP** del equipo (para bajar las imágenes del registry)

- **Una de las siguientes formas de autenticarse con Google Artifact Registry:**
  - **Con devcontainer** (recomendado si no querés instalar herramientas localmente):
    ver sección [Usar el devcontainer](#usar-el-devcontainer)
  - **Con gcloud CLI instalado localmente:**
    - Verificar: `gcloud --version`
    - Instalar: https://cloud.google.com/sdk/docs/install

### Opcionales

- `psql` — para conectarse directamente a Postgres
  - Mac: `brew install libpq && brew link --force libpq`
  - Ubuntu/Debian: `sudo apt install postgresql-client`

- `mongosh` — para conectarse directamente a MongoDB
  - Mac: `brew install mongosh`
  - Ubuntu/Debian/Instalador: https://www.mongodb.com/docs/mongodb-shell/install/

---

## Usar el devcontainer

Si no querés instalar `gcloud` localmente, podés usar el devcontainer incluido en el repo.
Tiene `gcloud` y el Docker CLI preinstalados; los comandos de Docker afectan al daemon de
tu máquina (no corren "adentro" del devcontainer).

**Requisitos:** VS Code + extensión [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)

1. Abrir el repo en VS Code
2. Cuando aparezca el aviso, hacer clic en **"Reopen in Container"** (o usar el comando
   `Dev Containers: Reopen in Container` desde la paleta)
3. Esperar a que el container se construya (solo la primera vez)
4. Autenticarse con Google (solo la primera vez):
   ```bash
   gcloud auth login
   ```
5. Seguir desde el paso [Levantar el sistema](#levantar-el-sistema)

Las credenciales quedan guardadas en tu máquina y persisten entre reconstrucciones del
devcontainer.

---

## Primer setup (solo la primera vez, sin devcontainer)

### 1. Autenticarse con Google Cloud

```bash
gcloud auth login
```

Se va a abrir el browser para autenticarse con tu cuenta de Google del equipo.

### 2. Copiar y completar el archivo de configuración

```bash
cp docker/.env.local.example docker/.env.local
```

Abrir `docker/.env.local` y completar los valores marcados con `*` en el ejemplo:

| Variable                                                                          | Dónde encontrarla                                                                                                              |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `REGISTRY_BASE`                                                                   | Pedirle a alguien del equipo que ya lo tenga, o ver `gcloud run services list --format="table(name, image)"`                   |
| `FIREBASE_CREDENTIALS_PATH`                                                       | Ruta absoluta al JSON del Firebase Admin SDK. Generarlo en Firebase Console > Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`                                     | dashboard.stripe.com > Developers > API keys / Webhooks (modo Test → `sk_test_...` / `whsec_...`)                              |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`                                     | Credenciales de AWS con permisos sobre los buckets de S3 — pedirlas a alguien del equipo con acceso                            |
| `PROFILES_AWS_REGION` / `PROFILES_AWS_S3_BUCKET`                                  | Región y nombre del bucket S3 de Perfiles (fotos de perfil de usuarios) — pedirlos al equipo                                   |
| `PRODUCTS_AWS_REGION` / `PRODUCTS_AWS_S3_BUCKET`                                  | Región y nombre del bucket S3 de Productos (imágenes de productos) — pedirlos al equipo                                        |

> Usar siempre las keys de **TEST** de Stripe, nunca las de producción.

---

## Uso diario

### Levantar el sistema

```bash
bash docker/start.sh
```

La primera vez va a tardar varios minutos descargando las imágenes. Las siguientes veces
es más rápido porque quedan cacheadas.

### Verificar que todo esté andando

```bash
curl http://localhost:8001/livez

docker ps --format "table {{.Names}}\t{{.Status}}"
```

Todos los servicios deberían aparecer como `Up ... (healthy)`.

### Parar el sistema

```bash
bash docker/stop.sh
```

Los datos de la base de datos **se conservan** entre reinicios. Para borrar todo y empezar
desde cero:

```bash
bash docker/stop.sh --reset-data
```

### Ver logs

```bash
docker compose --file docker/docker-compose.local.yml logs --follow

docker compose --file docker/docker-compose.local.yml logs --follow bazaar-orders-api
```

### Conectarse a las bases de datos

Postgres (todos los servicios excepto Carrito):

```bash
psql --host=localhost --username=is2 --command="\l"

psql --host=localhost --username=is2 --dbname=orders_db
# password: password
```

MongoDB (servicio de Carrito):

```bash
mongosh "mongodb://is2:password@localhost:27017/carts_db?authSource=admin"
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
| 8006     | Reviews     | Acceso directo.                                                           |
| 8007     | Wishlists   | Acceso directo.                                                           |
| 5432     | Postgres    | Base de datos (todos los servicios excepto Carrito).                     |
| 27017    | MongoDB     | Base de datos del servicio de Carrito.                                   |

### Hacer requests sin el Gateway

Para testear un servicio directamente sin JWT de Firebase, pasá los headers de identidad
a mano:

```bash
curl http://localhost:8001/orders/me \
  --header "X-User-ID: firebase-uid-del-usuario" \
  --header "X-User-Profile-ID: profile-id-del-usuario" \
  --header "X-User-Role: customer"
```

---

## Desarrollar con build local

Para probar cambios locales en un servicio sin pushear al registry:

1. Abrir `docker/docker-compose.local.yml`
2. En el servicio que modificaste, reemplazar `image:` por `build:`:

```yaml
# Antes:
bazaar-orders-api:
  image: ${REGISTRY_BASE}/bazaar-orders-api:${TAG_ORDERS}

# Después:
bazaar-orders-api:
  build:
    context: /ruta/al/repo/bazaar-orders
    dockerfile: Dockerfile
```

3. Reconstruir y levantar:

```bash
docker compose --env-file docker/.env.local \
               --file docker/docker-compose.local.yml \
               build --no-cache bazaar-orders-api

bash docker/start.sh
```

---

## Actualizar las imágenes

```bash
bash docker/stop.sh
bash docker/start.sh  # hace pull automáticamente antes de levantar
```

---

## Troubleshooting

### "Error response from daemon: pull access denied"

```bash
REGISTRY_HOST=$(grep REGISTRY_BASE docker/.env.local | cut --delimiter='=' --fields=2 | cut --delimiter='/' --fields=1)
gcloud auth configure-docker "$REGISTRY_HOST" --quiet
```

### Un servicio queda en "unhealthy"

```bash
docker compose --file docker/docker-compose.local.yml logs bazaar-NOMBRE-api
```

Causas comunes:
- `docker/.env.local` tiene valores incorrectos o vacíos
- La imagen para el tag `main` no existe aún (verificar que hay merges recientes a main en ese servicio)

### "El init-databases.sh no creó las bases de datos"

El script de init corre **solo** cuando `docker/data/postgres/` está vacío. Si ya existía
data de un arranque anterior, Postgres lo ignora. Para forzar la recreación:

```bash
bash docker/stop.sh --reset-data
bash docker/start.sh
```

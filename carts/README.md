# Bazaar Cart API

Este repositorio contiene el servicio backend de Bazaar Cart. Se trata de una API REST diseñada para gestionar los carritos de compra de los usuarios.

## Tabla de Contenidos

1.  [Introducción](#introducción)
2.  [Épicas del enunciado cubiertas](#épicas-del-enunciado-cubiertas)
3.  [Entorno de Desarrollo: DevContainers](#entorno-de-desarrollo-devcontainers)
4.  [Documentación de la API (OpenAPI)](#documentación-de-la-api-openapi)
5.  [Ejecución y Herramientas](#ejecución-y-herramientas)
6.  [Hooks (pre-commit)](#hooks-pre-commit)
7.  [Base de Datos](#base-de-datos)
8.  [Arquitectura](#arquitectura)
9.  [Testing](#testing)

## Introducción

La solución consiste en un servicio backend (API REST) construido en Python con **FastAPI** para la gestión del carrito de compras de cada usuario. Los datos se persisten en una base de datos **MongoDB** usando el driver oficial **PyMongo**.

Ver el enunciado completo del TP en [docs/enunciado.md](docs/enunciado.md).

## Épicas del enunciado cubiertas

A partir de las historias de usuario de [docs/enunciado.md](docs/enunciado.md):

- **Agregar producto al carrito** (Obligatoria) — agregar producto con cantidad, incrementar si ya existe, respetando el stock disponible (`CartRouter`, enriquecido vía `ProductsClient`).
- **Gestión del carrito** (Obligatoria) — ver, modificar cantidad y eliminar items, con recálculo de totales (`CartRouter`).

El carrito de cada usuario se modela como **un documento por item** en la colección `cart_items`, con un **índice compuesto único `(user_id, product_id)`** que garantiza que un mismo producto no aparezca duplicado en el carrito de un usuario. Para enriquecer la respuesta con datos del catálogo (nombre, precio, etc.), el servicio consulta vía HTTP al **servicio de productos** (`PRODUCTS_SERVICE_URL`).

## Entorno de Desarrollo: DevContainers

El repositorio está fuertemente acoplado y pensado para usarse con **DevContainers**.

### ¿Por qué usamos DevContainers (y por qué deberías usarlo)?

El objetivo principal es erradicar el clásico problema de _"en mi máquina sí funciona"_ y reducir el tiempo de configuración inicial de horas a minutos.
Al usar el DevContainer **no necesitas instalar Python, ni MongoDB, ni configurar entornos virtuales (venv) en tu computadora**. El contenedor actúa como tu sistema operativo de desarrollo, garantizando que todo el equipo trabaje exactamente con las mismas versiones de software, librerías y configuraciones de linters, sin importar si usas Windows, Mac o Linux.

### ¿Primera vez usándolo?

1.  Instala **Docker** en tu computadora.
2.  Instala la extensión **"Dev Containers"** en VS Code.
3.  Al abrir la carpeta de este proyecto, VS Code detectará la configuración y te mostrará una notificación en la esquina inferior derecha: **"Reopen in Container"** (Reabrir en Contenedor). Haz clic ahí. _(Si no sale, abre la paleta de comandos con `F1` y busca "Dev Containers: Reopen in Container")._

### ¿Qué hace bajo el capó?

Garantiza un entorno de desarrollo 100% reproducible utilizando `docker-compose.yml` para aislar dos servicios:

1.  **Un contenedor de base de datos MongoDB local:** Se levanta automáticamente junto a tu código. Elimina la necesidad de instalar Mongo en tu sistema, brindándote un entorno realista para el desarrollo y asegurando que las pruebas interactúen con una DB real.
2.  **El entorno de desarrollo Python (3.12):** Aquí corre tu extensión de VS Code. Automáticamente:
    - Descarga e instala todas las dependencias mediante `make install-requirements-dev`.
    - Ejecuta los tests la primera vez que se inicia para comprobar que tu entorno esté sano (`make test`).
    - Configura VS Code: Instala las extensiones de Ruff, Mypy, Docker, y pre-configura el auto-formateo al guardar.

_(Tip extra: En el archivo `.devcontainer/docker-compose.yml`, encontrarás un servicio comentado de **Mongo Express**. Puedes descomentarlo y recargar tu contenedor si prefieres tener una interfaz gráfica amigable en tu navegador para ver los datos de Mongo)._

## Documentación de la API (OpenAPI)

FastAPI genera automáticamente la documentación interactiva de la API basada en el estándar OpenAPI. Tienes dos formas de interactuar con ella:

**1. Documentación Viva (Interactiva):**
Mientras la API esté corriendo localmente (usando `make run-dev`), puedes acceder a través de tu navegador a:

- **Swagger UI:** [http://localhost:8080/docs](http://localhost:8080/docs) (Ideal para probar los endpoints directamente).
- **ReDoc:** [http://localhost:8080/redoc](http://localhost:8080/redoc) (Ideal para lectura estructurada).

**2. Documentación Estática (Archivo OpenAPI):**
Para integraciones con otras herramientas (como Postman, generadores de clientes frontend, etc.), mantenemos un archivo estático con la especificación completa en **`docs/openapi.json`**.

- **Nota para desarrolladores:** Si modificas un endpoint, sus parámetros o esquemas, debes actualizar este archivo antes de hacer commit. Para regenerarlo basándose en tu código actual, simplemente ejecuta:
  ```bash
  make docs
  ```

## Ejecución y Herramientas

El repositorio cuenta con un archivo `Makefile` en su raíz que facilita los comandos más comunes del día a día:

- **`make run-dev`**: Aplica las migraciones pendientes y levanta la API en modo desarrollo con hot reload en el puerto 8080.
- **`make run`**: Levanta la API en modo producción (sin reload).
- **`make migrate`**: Aplica las migraciones pendientes contra la base configurada en `MONGO_URI` / `MONGO_DB`.
- **`make migrate-status`**: Muestra qué migraciones están aplicadas y cuáles pendientes.
- **`make migrate-new NAME=<descripcion>`**: Genera un nuevo archivo de migración en `migrations/`.
- **`make docs`**: Genera/actualiza el archivo `docs/openapi.json`.
- **`make check-formatting`** y **`make check-linting`**: Ejecutan análisis de código y formateo utilizando **Ruff**.
- **`make check-typing`**: Realiza el chequeo de tipos estáticos con **Mypy**.
- **`make check`**: Atajo que corre los tres chequeos anteriores (formatting + linting + typing).
- **`make clean`**: Limpia archivos en caché (como `__pycache__` o reportes temporales).

## Hooks (pre-commit)

Para evitar que fallen los checks en CI por formato/lint o por mensajes de commit inválidos, usamos `pre-commit` para
forzar estas validaciones **antes de commitear**.

### Instalación

Si usás el **DevContainer**, no tenés que hacer nada: el `postCreateCommand` corre `make install-requirements-dev`, que instala `pre-commit` y registra los hooks automáticamente (ver más abajo qué comandos corre).

Si trabajás **sin DevContainer**, instalalo a mano:

1.  Instala `pre-commit`:

```bash
pip install pre-commit
```

2.  Instala los hooks del repo (incluye el hook `commit-msg` para `commitlint`):

```bash
pre-commit install
pre-commit install --hook-type commit-msg
```

### Uso

- Corre todos los hooks manualmente (útil la primera vez o antes de pushear):

```bash
pre-commit run -a
```

## Base de Datos

Aunque MongoDB es una base de datos **schemaless**, en este proyecto sí gestionamos cambios de esquema y de índices mediante un sistema de **migraciones versionadas**, usando la librería [`pymongo-migrate`](https://pypi.org/project/pymongo-migrate/). Los archivos viven en el directorio `migrations/`, se ejecutan en orden y cada uno define un `upgrade()` y un `downgrade()`.

**¿Qué se configura en la DB entonces?** Tanto los **índices** y las **restricciones de unicidad** como los **`$jsonSchema` validators** que Mongo aplica a las inserciones/updates. Por ejemplo, la migración `0001_create_cart_items_index.py` crea la colección `cart_items` con un validador (campos requeridos y tipos) y un **índice compuesto único `(user_id, product_id)`**, garantizando que un mismo producto no se duplique en el carrito de un usuario.

**Comandos relevantes** (ver sección [Ejecución y Herramientas](#ejecución-y-herramientas) para el detalle):

- `make migrate` — aplica las migraciones pendientes. `make run-dev` la corre automáticamente antes de levantar la API.
- `make migrate-status` — muestra el estado actual.
- `make migrate-new NAME=<descripcion>` — crea un nuevo archivo de migración.

**Cambios incompatibles en documentos existentes** (ej: renombrar campos, cambiar tipos): se resuelven con una nueva migración que recorra la colección y reescriba los documentos viejos en el `upgrade()`.

**Variables de entorno relevantes:**

- `MONGO_URI` — URI de conexión (ej: `mongodb://is2:password@db:27017/?authSource=admin`)
- `MONGO_DB` — nombre de la DB principal
- `MONGO_DB_TEST` — nombre de la DB usada por los tests unitarios
- `PRODUCTS_SERVICE_URL` — URL base del servicio de productos al que se consulta para enriquecer los items del carrito
- `PRODUCTS_SERVICE_TIMEOUT_SECONDS` — timeout (en segundos) para esas llamadas HTTP

## Arquitectura

El servicio emplea una arquitectura basada en múltiples capas desacopladas para mantener la lógica de negocio aislada y testeable. El flujo principal sigue la estructura:

```
Router  ->  Service  ->  Repository  ->  Model (Mongo)
                  \
                   ->  Client (servicios externos vía HTTP)
```

Esto permite separar las validaciones de la capa web (FastAPI + Pydantic en `app/api/schemas/`) de la lógica de negocio (`app/services/`) y de la persistencia (`app/repositories/`, PyMongo sobre MongoDB).

**Capas y responsabilidades:**

- **`app/api/routers/`** — endpoints FastAPI (`cart_router.py`, `health_router.py`).
- **`app/api/schemas/`** — schemas Pydantic de request/response.
- **`app/api/dependencies/`** — proveedores de dependencias inyectables (DB, usuario autenticado, cliente de productos).
- **`app/api/middlewares/`** — manejo centralizado de excepciones y logging de requests entrantes.
- **`app/api/config/`** — lifespan de la app, metadata de OpenAPI y configuración por entorno.
- **`app/services/`** — lógica de negocio (`CartService`). Los **modelos de dominio** viven en `app/services/models/` (ej: `User`, `CartItemView`, `AddCartItemData`) y los **protocolos** que abstraen colaboradores externos en `app/services/protocols/` (ej: `ProductsService`), lo cual facilita testear el service sin tocar HTTP real.
- **`app/repositories/`** — acceso a Mongo (`CartItemsRepository`). Los modelos de persistencia viven en `app/repositories/models/`.
- **`app/clients/`** — implementaciones concretas de los protocolos para servicios externos (ej: `products_client.py` para el servicio de productos).
- **`app/exceptions/`** — excepciones de dominio (ej: `NotFoundError`) que los middlewares mapean a respuestas HTTP.

La orquestación de la base de datos y los clientes externos se realiza a través de inyección de dependencias, gestionada en `app/api/dependencies/`.

## Testing

El Testing cuenta con dos partes fundamentales alojadas en carpetas separadas:

1.  **Tests unitarios (Pytest)**: Evalúan las capas internas (servicios, repositorios, routers) usando una instancia real de MongoDB local para alta fidelidad y aislamiento. Cada test empieza con una DB de test fresca (se hace drop de la DB en cada fixture). Se encuentran en el directorio `/tests/`.
    - Ejecutables desde la raíz con **`make test`**.
    - Exigen un mínimo de **70% de coverage** (cobertura) para ejecutarse de forma exitosa.
    - [User Guide Pytest](https://docs.pytest.org/)
2.  **Tests End-To-End (Integración)**: Validan toda la aplicación levantando contenedores Docker reales (Base de datos MongoDB + la imagen de la API construida) y sometiéndolos a peticiones HTTP reales simulando casos de uso de usuarios a través de Postman (Newman).
    - Se encuentran en la carpeta `/integration-tests/`.
    - Se ejecutan moviéndose a dicha carpeta y utilizando su propio Makefile: `cd integration-tests && make test`. (automatiza el proceso sin requerir setup de `.env` manual).
    - Este proceso automatizado levanta todo, corre las pruebas de Newman, guarda los logs en `logs/api-container.logs` y desmantela los contenedores automáticamente.

# Bazaar Profiles API

Este repositorio contiene el servicio backend de Bazaar Profiles. Se trata de una API REST diseñada para gestionar de forma integral los perfiles de usuario de la plataforma.

## Tabla de Contenidos

1.  [Introducción](#introducción)
2.  [Épicas del enunciado cubiertas](#épicas-del-enunciado-cubiertas)
3.  [Entorno de Desarrollo: DevContainers](#entorno-de-desarrollo-devcontainers)
4.  [Documentación de la API (OpenAPI)](#documentación-de-la-api-openapi)
5.  [Ejecución y Herramientas](#ejecución-y-herramientas)
6.  [Hooks (pre-commit)](#hooks-pre-commit)
7.  [Base de Datos y Migraciones](#base-de-datos-y-migraciones)
8.  [Arquitectura](#arquitectura)
9.  [Testing](#testing)

## Introducción

La solución consiste en un servicio backend (API REST) construido en Python con **FastAPI** para la gestión de perfiles de usuario. Los datos se persisten en una base de datos PostgreSQL, administrada a través del ORM SQLAlchemy y versionada utilizando migraciones con Alembic.

Ver el enunciado completo del TP en [docs/enunciado.md](docs/enunciado.md).

## Épicas del enunciado cubiertas

A partir de las historias de usuario de [docs/enunciado.md](docs/enunciado.md). El login y registro de credenciales en sí los maneja Firebase Auth (fuera de este servicio); profiles gestiona la entidad de dominio asociada:

- **Registro de usuarios** (Obligatoria) — creación del perfil de dominio tras el registro en Firebase Auth (`POST /user-profiles`).
- **Edición de perfil** (Obligatoria) — actualización de nombre, foto y descripción con validaciones (`PUT /user-profiles/{id}`).
- **Visualización de perfil propio** (Obligatoria) — datos propios y resumen de publicaciones activas (`GET /user-profiles/me`).
- **Visualización de perfil público** (Optativa) — datos públicos de otro usuario, ocultando perfiles bloqueados (`GET /user-profiles/{id}`).
- **Listar usuarios del sistema** (Obligatoria, épica Administración) — listado paginado con búsqueda por email/nombre (`AdminRouter`).
- **Bloquear y desbloquear usuario** (Obligatoria, épica Administración) — bloqueo/desbloqueo, con sincronización hacia Productos (`AdminRouter`).
- **Métricas del sistema** (Obligatoria, épica Métricas) — la porción de usuarios registrados totales y por período (`MetricsRouter`).

## Entorno de Desarrollo: DevContainers

El repositorio está fuertemente acoplado y pensado para usarse con **DevContainers**.

### ¿Por qué usamos DevContainers (y por qué deberías usarlo)?

El objetivo principal es erradicar el clásico problema de *"en mi máquina sí funciona"* y reducir el tiempo de configuración inicial de horas a minutos.
Al usar el DevContainer **no necesitas instalar Python, ni PostgreSQL, ni configurar entornos virtuales (venv) en tu computadora**. El contenedor actúa como tu sistema operativo de desarrollo, garantizando que todo el equipo trabaje exactamente con las mismas versiones de software, librerías y configuraciones de linters, sin importar si usas Windows, Mac o Linux.

### ¿Primera vez usándolo?

1.  Instala **Docker** en tu computadora.
2.  Instala la extensión **"Dev Containers"** en VS Code.
3.  Al abrir la carpeta de este proyecto, VS Code detectará la configuración y te mostrará una notificación en la esquina inferior derecha: **"Reopen in Container"** (Reabrir en Contenedor). Haz clic ahí. *(Si no sale, abre la paleta de comandos con `F1` y busca "Dev Containers: Reopen in Container").*

### ¿Qué hace bajo el capó?

Garantiza un entorno de desarrollo 100% reproducible utilizando `docker-compose.yml` para aislar dos servicios:

1.  **Un contenedor de base de datos Postgres local:** Se levanta automáticamente junto a tu código. Elimina la necesidad de instalar Postgres en tu sistema, brindándote un entorno realista para el desarrollo y asegurando que las pruebas interactúen con una DB real.
2.  **El entorno de desarrollo Python (3.12):** Aquí corre tu extensión de VS Code. Automáticamente:
      - Descarga e instala todas las dependencias mediante `make install-requirements-dev`.
      - Ejecuta los tests la primera vez que se inicia para comprobar que tu entorno esté sano (`make test`).
      - Configura VS Code: Instala las extensiones de Ruff, Mypy, Docker, y pre-configura el auto-formateo al guardar.
      - Monta tus credenciales (`~/.claude`) y el binario (`~/.local/bin/claude`) de **Claude Code** desde tu máquina, e instala la extensión `Anthropic.claude-code`, para que puedas usarlo directamente dentro del contenedor sin reconfigurar nada. Las convenciones del repo para trabajar con Claude están en [CLAUDE.md](CLAUDE.md).

*(Tip extra: En el archivo `.devcontainer/docker-compose.yml`, encontrarás un servicio comentado de **Adminer**. Puedes descomentarlo y recargar tu contenedor si prefieres tener una interfaz gráfica amigable en tu navegador para ver los datos de Postgres).*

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

  - **`make run-dev`**: Levanta la API en modo desarrollo con hot reload en el puerto 8080.
  - **`make docs`**: Genera/actualiza el archivo `docs/openapi.json`.
  - **`make check-formatting`** y **`make check-linting`**: Ejecutan análisis de código y formateo utilizando **Ruff**.
  - **`make check-typing`**: Realiza el chequeo de tipos estáticos con **Mypy**.
  - **`make clean`**: Limpia archivos en caché (como `__pycache__` o reportes temporales).
  - **`make db-migration m="..."`**: Crea una nueva migración autogenerada con el mensaje provisto.
  - **`make db-upgrade` / `db-rollback`**: Corre o revierte migraciones en tu base de datos local.

## Hooks (pre-commit)

Para evitar que fallen los checks en CI por formato/lint o por mensajes de commit inválidos, usamos `pre-commit` para
forzar estas validaciones **antes de commitear**.

### Instalación

Si usás el **DevContainer**, no tenés que hacer nada: el `postCreateCommand` corre `make install-requirements-dev`, que instala `pre-commit` y registra los hooks automáticamente (ver más abajo qué comandos corre).

Si trabajás **sin DevContainer**, instalalo a mano:

1. Instala `pre-commit`:

```bash
pip install pre-commit
```

2. Instala los hooks del repo (incluye el hook `commit-msg` para `commitlint`):

```bash
pre-commit install
pre-commit install --hook-type commit-msg
```

### Uso

- Corre todos los hooks manualmente (útil la primera vez o antes de pushear):

```bash
pre-commit run -a
```

## Base de Datos y Migraciones

Manejamos el esquema y la sincronización de la base de datos a través de **Alembic**. La configuración principal de migraciones reside en el directorio `/alembic/`.

Flujo correcto al alterar modelos de la base de datos (dentro de `app/bdd/models/`):

1.  **Generar la migración**: Desde la consola, ejecuta `make db-migration m="descripcion_del_cambio"`.
2.  **Auditar el código**: Alembic generará un archivo bajo `alembic/versions/`. Ábrelo y verifica manualmente que las funciones `upgrade()` y `downgrade()` hagan los cambios deseados (Alembic no es perfecto mapeando renombres de columnas, índices especiales o borrados en cascada).
3.  **Aplicar la migración**: Valida el cambio en tu DB corriendo `make db-upgrade`.

**Buenas Prácticas:**

  - **No** modifiques archivos de migración que ya estén *mergeados* en la rama principal o de producción. Si erraste y el cambio ya es público, crea una **nueva migración** arreglando el de la pre-existente.
  - **Cuándo commitear**: Solo agrega un script de versión en Git **después de validar localmente** que tanto el `upgrade` como el `downgrade` funcionan (puedes probar el downgrade corriendo `make db-rollback`) y aplican los cambios correctamente a tu BD.
  - **Nombres descriptivos**: Usa mensajes explicativos al correr el make (`m="add user external id"` en lugar de `m="fix db"`).

## Arquitectura

El servicio emplea una arquitectura basada en múltiples capas desacopladas para mantener la lógica de negocio aislada y testeable. El flujo principal sigue la estructura: `Router -> Service -> Repository -> Model`, permitiendo separar las validaciones de la capa web (FastAPI y Pydantic) de la persistencia de datos (SQLAlchemy).

La orquestación de la base de datos se realiza a través de inyección de dependencias, gestionada en el directorio `/app/dependencies/`.

## Testing

El Testing cuenta con dos partes fundamentales alojadas en carpetas separadas:

1.  **Tests unitarios (Pytest)**: Evalúan las capas internas (servicios, utilidades) contra dependencias mockeadas o en memoria para alta velocidad y aislamiento. Se encuentran en el directorio `/tests/`.
      - Ejecutables desde la raíz con **`make test`**.
      - Exigen un mínimo de **70% de coverage** (cobertura) para ejecutarse de forma exitosa.
      - [User Guide Pytest](https://docs.pytest.org/)
2.  **Tests End-To-End (Integración)**: Validan toda la aplicación levantando contenedores Docker reales (Base de datos Postgres + la imagen de la API construida) y sometiéndolos a peticiones HTTP reales simulando casos de uso de usuarios a través de Postman (Newman).
      - Se encuentran en la carpeta `/integration-tests/`.
      - Se ejecutan moviéndose a dicha carpeta y utilizando su propio Makefile: `cd integration-tests && make test`. (automatiza el proceso sin requerir setup de `.env` manual).
      - Este proceso automatizado levanta todo, corre las pruebas de Newman, guarda los logs en `logs/api-container.logs` y desmantela los contenedores automáticamente.
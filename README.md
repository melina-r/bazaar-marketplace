# Bazaar Profiles API

Este repositorio contiene el servicio backend de Bazaar Profiles. Se trata de una API REST diseñada para gestionar de forma integral los perfiles de usuario de la plataforma.

## Tabla de Contenidos
1. [Introducción](#introducción)
2. [Entorno de Desarrollo: DevContainers](#entorno-de-desarrollo-devcontainers)
3. [Ejecución y Herramientas](#ejecución-y-herramientas)
4. [Base de Datos y Migraciones](#base-de-datos-y-migraciones)
5. [Arquitectura](#arquitectura)
6. [Testing](#testing)

## Introducción

La solución consiste en un servicio backend (API REST) construido en Python con **FastAPI** para la gestión de perfiles de usuario. Los datos se persisten en una base de datos PostgreSQL, administrada a través del ORM SQLAlchemy y versionada utilizando migraciones con Alembic.

## Entorno de Desarrollo: DevContainers

El repositorio está fuertemente acoplado y pensado para usarse con **DevContainers**. 

**¿Primera vez usando DevContainers?**
Solo necesitas tener instalado Docker y la extensión "Dev Containers" en VS Code. Al abrir la carpeta, el editor te sugerirá "Reopen in Container" (Reabrir en Contenedor). Puedes leer la [guía de inicio rápido oficial de Microsoft aquí](https://code.visualstudio.com/docs/devcontainers/containers).

**¿Qué incluye y qué hace nuestro DevContainer?**
Garantiza un entorno de desarrollo 100% reproducible. Internamente utiliza `docker-compose.yml` para aislar dos servicios:
1. **Un contenedor de base de datos Postgres local:** Se levanta automáticamente junto a tu código. Elimina la necesidad de usar SQLite en memoria o instalar Postgres en tu sistema, brindándote un entorno realista para el desarrollo y asegurando que las pruebas interactúen con una DB real.
2. **El entorno de desarrollo Python (3.12):** Aquí corre tu extensión de VS Code. Automáticamente:
   - Descarga e instala todas las dependencias mediante `make install-requirements-dev` en la creación del contenedor.
   - Ejecuta los tests la primera vez que se inicia comprobando que todo en tu entorno funcione (`make test`).
   - Configura VS Code: Instala las extensiones de Ruff, Mypy, Docker, etc., y pre-configura el auto-formateo.

*(Tip extra: En el archivo `.devcontainer/docker-compose.yml`, encontrarás un servicio comentado de **Adminer**. Puedes descomentarlo y recargar tu contenedor si prefieres tener una interfaz gráfica en tu navegador para ver los datos de Postgres).*

## Ejecución y Herramientas

El repositorio cuenta con un archivo `Makefile` en su raíz que facilita los comandos más comunes del día a día:

- **`make run-dev`**: Levanta la API en modo desarrollo con hot reload en el puerto 8080.
- **`make check-formatting`** y **`make check-linting`**: Ejecutan análisis de código y formateo utilizando **Ruff**.
- **`make check-typing`**: Realiza el chequeo de tipos estáticos con **Mypy**.
- **`make clean`**: Limpia archivos en caché (como `__pycache__` o reportes temporales).
- **`make db-migration m="..."`**: Crea una nueva migración autogenerada con el mensaje provisto.
- **`make db-upgrade` / `db-rollback`**: Corre o revierte migraciones en tu base de datos local.

## Base de Datos y Migraciones

Manejamos el esquema y la sincronización de la base de datos a través de **Alembic**. La configuración principal de migraciones reside en el directorio `/alembic/`.

Flujo correcto al alterar modelos de la base de datos (dentro de `app/bdd/models/`):

1. **Generar la migración**: Desde la consola, ejecuta `make db-migration m="descripcion_del_cambio"`.
2. **Auditar el código**: Alembic generará un archivo bajo `alembic/versions/`. Ábrelo y verifica manualmente que las funciones `upgrade()` y `downgrade()` hagan los cambios deseados (Alembic no es perfecto mapeando renombres de columnas, índices especiales o borrados en cascada).
3. **Aplicar la migración**: Valida el cambio en tu DB corriendo `make db-upgrade`.

**Buenas Prácticas:**
- **No** modifiques archivos de migración que ya estén *mergeados* en la rama principal o de producción. Si erraste y el cambio ya es público, crea una **nueva migración** arreglando el de la pre-existente.
- **Cuándo commitear**: Solo agrega un script de versión en Git **después de validar localmente** que tanto el `upgrade` como el `downgrade` funcionan (puedes probar el downgrade corriendo `make db-rollback`) y aplican los cambios correctamente a tu BD.
- **Nombres descriptivos**: Usa mensajes explicativos al correr el make (`m="add user external id"` en lugar de `m="fix db"`).

## Arquitectura

El servicio emplea una arquitectura basada en múltiples capas desacopladas para mantener la lógica de negocio aislada y testeable. El flujo principal sigue la estructura: `Router -> Service -> Repository -> Model`, permitiendo separar las validaciones de la capa web (FastAPI y Pydantic) de la persistencia de datos (SQLAlchemy).

La orquestación de la base de datos se realiza a través de inyección de dependencias, gestionada en el directorio `/app/dependencies/`.

## Testing

El Testing cuenta con dos partes fundamentales alojadas en carpetas separadas:

1. **Tests unitarios (Pytest)**: Evalúan las capas internas (servicios, utilidades) contra dependencias mockeadas o en memoria para alta velocidad y aislamiento. Se encuentran en el directorio `/tests/`. 
   - Ejecutables desde la raíz con **`make test`**. 
   - Exigen un mínimo de **70% de coverage** (cobertura) para ejecutarse de forma exitosa.
   - [User Guide Pytest](https://docs.pytest.org/)
2. **Tests End-To-End (Integración)**: Validan toda la aplicación levantando contenedores Docker reales (Base de datos Postgres + la imagen de la API construida) y sometiéndolos a peticiones HTTP reales simulando casos de uso de usuarios a través de Postman (Newman).
   - Se encuentran en la carpeta `/integration-tests/`.
   - Se ejecutan moviéndose a dicha carpeta y utilizando su propio Makefile: `cd integration-tests && make test`. (automatiza el proceso sin requerir setup de `.env` manual).
   - Este proceso automatizado levanta todo, corre las pruebas de Newman, guarda los logs en `logs/api-container.logs` y desmantela los contenedores automáticamente.

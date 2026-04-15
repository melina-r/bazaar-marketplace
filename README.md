# Bazaar Profiles API

Este repositorio contiene el servicio backend de Bazaar Profiles. Se trata de una API REST diseñada para gestionar de forma integral los perfiles de usuario de la plataforma.

## Tabla de Contenidos
1. [Introducción](#introducción)
2. [Entorno de Desarrollo: DevContainers](#entorno-de-desarrollo-devcontainers)
3. [Ejecución y Herramientas](#ejecución-y-herramientas)
4. [Base de Datos y Migraciones](#base-de-datos-y-migraciones)
5. [Testing](#testing)

## Introducción

La solución consiste en un servicio backend (API REST) construido en Python con **FastAPI** para la gestión de perfiles de usuario. Los datos se persisten en una base de datos PostgreSQL, administrada a través del ORM SQLAlchemy y versionada utilizando migraciones con Alembic.

## Entorno de Desarrollo: DevContainers

El repositorio está fuertemente acoplado y pensado para usarse con **DevContainers**. 

**¿Primera vez usando DevContainers?**
Solo necesitas tener instalado Docker y la extensión "Dev Containers" en VS Code. Al abrir la carpeta, el editor te sugerirá "Reopen in Container" (Reabrir en Contenedor). Puedes leer la [guía de inicio rápido oficial de Microsoft aquí](https://code.visualstudio.com/docs/devcontainers/containers).

**¿Por qué usar DevContainers?**
Garantiza un entorno de desarrollo 100% reproducible. Al abrir el proyecto con **VS Code + DevContainers**, automáticamente:
- Instala Python, NodeJS y todas las dependencias del proyecto.
- Configura las herramientas de desarrollo, linters y tipado estricto (Ruff, Mypy).
- Resuelve definitivamente el clásico problema de *"en mi máquina sí funciona"*.

## Ejecución y Herramientas

El repositorio cuenta con un archivo `Makefile` en su raíz que facilita los comandos más comunes del día a día:

- **`make run-dev`**: Levanta la API en modo desarrollo con hot reload en el puerto 8080.
- **`make check-formatting`** y **`make check-linting`**: Ejecutan análisis de código y formateo utilizando **Ruff**.
- **`make check-typing`**: Realiza el chequeo de tipos estáticos con **Mypy**.
- **`make clean`**: Limpia archivos en caché (como `__pycache__` o reportes temporales).

## Base de Datos y Migraciones

Manejamos el esquema y la sincronización de la base de datos a través de **Alembic**. La configuración principal de migraciones reside en el directorio `/alembic/`.

Flujo correcto al alterar modelos de la base de datos (dentro de `app/bdd/models/`):
1. **Generar la migración**: Desde la consola, ejecuta `alembic revision --autogenerate -m "descripcion"`.
2. **Auditar el código**: Alembic generará un archivo bajo `alembic/versions/`. Ábrelo y verifica manualmente que las funciones `upgrade()` y `downgrade()` hagan los cambios deseados.
3. **Aplicar la migración**: Valida el cambio en tu DB corriendo `alembic upgrade head`.

## Testing

El Testing cuenta con dos partes fundamentales alojadas en carpetas separadas:

1. **Tests unitarios (Pytest)**: Evalúan lógicas aisladas del sistema. Se encuentran en el directorio `/tests/`. 
   - Ejecutables desde la raíz con **`make test`**. 
   - Exigen un mínimo de **70% de coverage** (cobertura) para ejecutarse de forma exitosa.
2. **Tests End-To-End (Integración)**: Validan toda la aplicación levantando contenedores Docker reales (Base de datos + la imagen de la API construida) y sometiéndolos a peticiones HTTP contra la API utilizando colecciones de Postman (Newman).
   - Se encuentran en la carpeta `/integration-tests/`.
   - Se ejecutan moviéndose a dicha carpeta y utilizando su propio Makefile: `cd integration-tests && make test`.
   - Este proceso automatizado levanta todo, corre las pruebas de Newman, guarda los logs en `logs/api-container.logs` y desmantela los contenedores automáticamente.

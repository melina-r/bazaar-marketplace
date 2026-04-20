from collections.abc import AsyncGenerator

from fastapi import FastAPI
from fastapi.concurrency import asynccontextmanager

from app.api.config.environment_configuration import environment_configuration
from app.logger.application_logger import application_logger


async def _on_startup() -> None:
    # Startup logic, such as initializing database connections, loading configurations, etc.
    pass


async def _on_shutdown() -> None:
    # Shutdown logic, such as closing database connections, cleaning up resources, etc.
    pass


@asynccontextmanager
async def api_lifespan(app: FastAPI) -> AsyncGenerator:
    try:
        application_logger.emit_info(f"Starting up {app.title}...")
        await _on_startup()
        application_logger.emit_info(f"Starting up {app.title}... [DONE]")

        application_logger.emit_info(
            f"{app.title} listening at http://localhost:{environment_configuration.port}/"
        )
        yield
    except Exception as exception:
        application_logger.emit_critical(f"Failed during startup: {str(exception)}")
        raise exception
    finally:
        application_logger.emit_info(f"Shutting down {app.title}...")
        await _on_shutdown()
        application_logger.emit_info(f"Shutting down {app.title}... [DONE]")

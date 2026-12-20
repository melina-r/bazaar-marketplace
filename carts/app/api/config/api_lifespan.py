from collections.abc import AsyncGenerator

from fastapi import FastAPI
from fastapi.concurrency import asynccontextmanager

import app.api.dependencies.database as database_module
from app.api.config.environment_configuration import environment_configuration
from app.logger.application_logger import application_logger


async def _on_shutdown() -> None:
    database_module.mongo_client.close()


@asynccontextmanager
async def api_lifespan(app: FastAPI) -> AsyncGenerator:
    try:
        application_logger.emit_info(f"Starting up {app.title}...")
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

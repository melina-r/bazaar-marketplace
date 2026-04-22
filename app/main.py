from fastapi import FastAPI

from app.api.config.api_lifespan import api_lifespan
from app.api.config.api_metadata import API_METADATA
from app.api.config.environment_configuration import environment_configuration
from app.api.middlewares.exception_handlers import register_exception_handlers
from app.api.middlewares.incoming_http_request_logger_middleware import (
    IncomingHTTPRequestLoggerMiddleware,
)
from app.api.routers.routes import register_routes
from app.logger.application_logger import application_logger


def create_app() -> FastAPI:
    application_logger.emit_info(
        "Obtaining configuration...",
    )
    application_logger.emit_info(
        "Obtaining configuration... [DONE]",
        {"configuration": environment_configuration.model_dump(mode="json")},
    )

    app = FastAPI(**API_METADATA, lifespan=api_lifespan)

    application_logger.emit_info("Setting up Middlewares...")
    register_exception_handlers(app)
    if environment_configuration.log_incoming_http_requests:
        app.add_middleware(IncomingHTTPRequestLoggerMiddleware)
    application_logger.emit_info("Setting up Middlewares... [DONE]")

    application_logger.emit_info("Setting up Routes...")
    register_routes(app)
    application_logger.emit_info("Setting up Routes... [DONE]")

    return app


app = create_app()

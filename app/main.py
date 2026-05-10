import typing

from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi

from app.api.config.api_lifespan import api_lifespan
from app.api.config.api_metadata import API_METADATA
from app.api.config.environment_configuration import environment_configuration
from app.api.config.openapi_product_request_bodies import (
    enrich_product_create_and_update_openapi,
)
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

    _patch_openapi_for_product_bodies(app)

    return app


def _patch_openapi_for_product_bodies(app: FastAPI) -> None:
    """OpenAPI no infiere requestBody cuando el endpoint solo usa Request."""

    def openapi() -> dict[str, typing.Any]:
        if app.openapi_schema:
            return app.openapi_schema
        openapi_schema = get_openapi(
            title=app.title,
            version=app.version,
            openapi_version=app.openapi_version,
            summary=app.summary,
            description=app.description,
            terms_of_service=app.terms_of_service,
            contact=app.contact,
            license_info=app.license_info,
            routes=app.routes,
            webhooks=app.webhooks.routes,
            tags=app.openapi_tags,
            servers=app.servers,
            separate_input_output_schemas=app.separate_input_output_schemas,
        )
        enrich_product_create_and_update_openapi(openapi_schema)
        app.openapi_schema = openapi_schema
        return openapi_schema

    app.openapi = openapi  # type: ignore[method-assign]


app = create_app()

from http import HTTPStatus

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.api.schemas.error_response import ErrorResponse
from app.exceptions.conflict_error import ConflictError
from app.exceptions.domain_error import DomainError
from app.exceptions.invalid_input_error import InvalidInputError
from app.exceptions.not_found_error import NotFoundError
from app.exceptions.permissions_error import PermissionsError
from app.exceptions.products_service_unavailable_error import ProductsServiceUnavailableError
from app.exceptions.service_unavailable_error import ServiceUnavailableError
from app.exceptions.storage_error import StorageError
from app.logger.application_logger import application_logger

PROBLEM_CONTENT_TYPE = "application/problem+json"


def _build_json_error_response(status_code: int, detail: str, instance: str) -> JSONResponse:
    title = HTTPStatus(status_code).phrase.title()
    body = ErrorResponse(title=title, status=status_code, detail=detail, instance=instance)
    return JSONResponse(
        status_code=status_code,
        media_type=PROBLEM_CONTENT_TYPE,
        content=body.model_dump(),
    )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_warning(
            f"Known HTTP exception occurred: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            exc.status_code,
            detail,
            request.url.path,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = "; ".join(
            f"{' -> '.join(str(loc) for loc in e['loc'])}: {e['msg']}" for e in exc.errors()
        )
        application_logger.emit_warning(
            f"Request validation error occurred: '[{error_class}] {detail}'"
        )

        return _build_json_error_response(
            status.HTTP_400_BAD_REQUEST,
            detail,
            request.url.path,
        )

    @app.exception_handler(DomainError)
    async def domain_error_handler(request: Request, exc: DomainError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_warning(
            f"Domain error occurred: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_400_BAD_REQUEST,
            detail,
            request.url.path,
        )

    @app.exception_handler(PermissionsError)
    async def permissions_handler(request: Request, exc: PermissionsError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_warning(
            f"Permissions error occurred: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_403_FORBIDDEN,
            detail,
            request.url.path,
        )

    @app.exception_handler(NotFoundError)
    async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_warning(
            f"Resource not found: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_404_NOT_FOUND,
            detail,
            request.url.path,
        )

    @app.exception_handler(ConflictError)
    async def already_exists_handler(request: Request, exc: ConflictError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_warning(
            f"Resource already exists: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_409_CONFLICT,
            detail,
            request.url.path,
        )

    @app.exception_handler(InvalidInputError)
    async def invalid_input_handler(request: Request, exc: InvalidInputError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_warning(
            f"Invalid input: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_400_BAD_REQUEST,
            detail,
            request.url.path,
        )

    @app.exception_handler(StorageError)
    async def storage_error_handler(request: Request, exc: StorageError) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_error(
            f"Storage error: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_502_BAD_GATEWAY,
            detail,
            request.url.path,
        )

    @app.exception_handler(ServiceUnavailableError)
    async def service_unavailable_handler(
        request: Request, exc: ServiceUnavailableError
    ) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_error(f"Service unavailable: '[{error_class}] {detail}'")
        return _build_json_error_response(status.HTTP_502_BAD_GATEWAY, detail, request.url.path)

    @app.exception_handler(ProductsServiceUnavailableError)
    async def products_service_unavailable_handler(
        request: Request, exc: ProductsServiceUnavailableError
    ) -> JSONResponse:
        error_class = type(exc).__name__
        detail = exc.detail
        application_logger.emit_error(
            f"Products service unavailable: '[{error_class}] {detail}'",
        )

        return _build_json_error_response(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail,
            request.url.path,
        )

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception) -> JSONResponse:
        error_class = type(exc).__name__
        message_text = str(exc)
        application_logger.emit_error(
            f"Unexpected error occurred: '[{error_class}] {message_text}'"
        )

        return _build_json_error_response(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "An unexpected error occurred",
            request.url.path,
        )

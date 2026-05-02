from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from loguru import logger

from app.api.schemas.error_response import ErrorResponse
from app.exceptions.already_exists_error import AlreadyExistsError
from app.exceptions.not_found_error import NotFoundError

PROBLEM_CONTENT_TYPE = "application/problem+json"
ERROR_DESCRIPTIONS = {
    status.HTTP_400_BAD_REQUEST: "Bad request error",
    status.HTTP_404_NOT_FOUND: "Item not found",
    status.HTTP_409_CONFLICT: "Conflict error",
    status.HTTP_500_INTERNAL_SERVER_ERROR: "Unexpected server error",
}


def _build_json_error_response(status: int, title: str, detail: str, instance: str) -> JSONResponse:
    body = ErrorResponse(title=title, status=status, detail=detail, instance=instance)
    return JSONResponse(
        status_code=status,
        media_type=PROBLEM_CONTENT_TYPE,
        content=body.model_dump(),
    )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
        logger.error("HTTP error: {} {} - {}", request.method, request.url, exc.detail)
        return _build_json_error_response(
            exc.status_code,
            ERROR_DESCRIPTIONS.get(exc.status_code, "HTTP error"),
            exc.detail,
            str(request.url),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        detail = "; ".join(
            f"{' -> '.join(str(loc) for loc in e['loc'])}: {e['msg']}" for e in exc.errors()
        )
        logger.error("Validation error: {} {} - {}", request.method, request.url, detail)
        return _build_json_error_response(
            status.HTTP_400_BAD_REQUEST,
            ERROR_DESCRIPTIONS[status.HTTP_400_BAD_REQUEST],
            detail,
            str(request.url),
        )

    @app.exception_handler(NotFoundError)
    async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
        logger.error("Not found: {} {} - {}", request.method, request.url, exc.detail)
        return _build_json_error_response(
            status.HTTP_404_NOT_FOUND,
            ERROR_DESCRIPTIONS[status.HTTP_404_NOT_FOUND],
            exc.detail,
            str(request.url),
        )

    @app.exception_handler(AlreadyExistsError)
    async def already_exists_handler(request: Request, exc: AlreadyExistsError) -> JSONResponse:
        logger.error("Already exists: {} {} - {}", request.method, request.url, exc.detail)
        return _build_json_error_response(
            status.HTTP_409_CONFLICT,
            ERROR_DESCRIPTIONS[status.HTTP_409_CONFLICT],
            exc.detail,
            str(request.url),
        )

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unexpected error: {} {}", request.method, request.url)
        return _build_json_error_response(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            ERROR_DESCRIPTIONS[status.HTTP_500_INTERNAL_SERVER_ERROR],
            "An unexpected error occurred",
            str(request.url),
        )

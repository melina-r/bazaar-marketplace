from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from loguru import logger

from app.api.schemas.error_response import ErrorResponse
from app.exceptions.conflict_error import ConflictError
from app.exceptions.not_found_error import NotFoundError

PROBLEM_CONTENT_TYPE = "application/problem+json"
ERROR_DESCRIPTIONS = {
    409: "Conflict error",
    422: "Validation error",
    404: "Item not found",
    500: "Unexpected server error",
}


def _build_json_error_response(status: int, title: str, detail: str, instance: str) -> JSONResponse:
    body = ErrorResponse(title=title, status=status, detail=detail, instance=instance)
    return JSONResponse(
        status_code=status,
        media_type=PROBLEM_CONTENT_TYPE,
        content=body.model_dump(),
    )


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(ConflictError)
    async def conflict_handler(request: Request, exc: ConflictError) -> JSONResponse:
        logger.error("Conflict: {} {} - {}", request.method, request.url, exc.detail)
        return _build_json_error_response(
            409,
            ERROR_DESCRIPTIONS[409],
            exc.detail,
            str(request.url),
        )

    @app.exception_handler(NotFoundError)
    async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
        logger.error("Not found: {} {} - {}", request.method, request.url, exc.detail)
        return _build_json_error_response(
            404,
            ERROR_DESCRIPTIONS[404],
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
            422,
            ERROR_DESCRIPTIONS[422],
            detail,
            str(request.url),
        )

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unexpected error: {} {}", request.method, request.url)
        return _build_json_error_response(
            500,
            ERROR_DESCRIPTIONS[500],
            "An unexpected error occurred",
            str(request.url),
        )

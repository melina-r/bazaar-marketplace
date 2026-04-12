from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from loguru import logger
from app.exceptions import NotFoundError
from app.api.schema.error import ErrorResponse

PROBLEM_CONTENT_TYPE = "application/problem+json"
ERROR_DESCRIPTIONS = {
    400: "Bad request error",
    404: "Item not found",
    500: "Unexpected server error",
}


def error_schema(status_code: int) -> dict:
    return {
        status_code: {
            "description": ERROR_DESCRIPTIONS.get(status_code, "Unknown error"),
            "content": {
                "application/problem+json": {
                    "schema": ErrorResponse.model_json_schema()
                }
            },
        }
    }


def _problem(status: int, title: str, detail: str, instance: str) -> JSONResponse:
    body = ErrorResponse(title=title, status=status, detail=detail, instance=instance)
    return JSONResponse(
        status_code=status,
        media_type=PROBLEM_CONTENT_TYPE,
        content=body.model_dump(),
    )


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(NotFoundError)
    async def not_found_handler(request: Request, exc: NotFoundError):
        logger.error("Not found: {} {} - {}", request.method, request.url, exc.detail)
        return _problem(404, ERROR_DESCRIPTIONS[404], exc.detail, str(request.url))

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError):
        detail = "; ".join(
            f"{' -> '.join(str(loc) for loc in e['loc'])}: {e['msg']}" for e in exc.errors()
        )
        logger.error("Validation error: {} {} - {}", request.method, request.url, detail)
        return _problem(400, ERROR_DESCRIPTIONS[400], detail, str(request.url))

    @app.exception_handler(Exception)
    async def unhandled_handler(request: Request, exc: Exception):
        logger.exception("Unexpected error: {} {}", request.method, request.url)
        return _problem(500, ERROR_DESCRIPTIONS[500], "An unexpected error occurred", str(request.url))

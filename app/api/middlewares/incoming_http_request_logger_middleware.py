import time

from fastapi import Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request

from app.logger.application_logger import application_logger

MAX_LOGGED_BODY_BYTES = 64 * 1024


class IncomingHTTPRequestLoggerMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        start_time = time.perf_counter()
        request_info = {
            "method": request.method.upper(),
            "path": request.url.path,
            "query_params": dict(request.query_params.items()),
            "body": await self._safe_body_for_log(request),
        }

        application_logger.emit_debug(
            "Incoming HTTP request received",
            {"request": {**request_info}},
        )

        response = await call_next(request)

        end_time = time.perf_counter()
        duration_in_milliseconds = (end_time - start_time) * 1000

        responseInfo = {
            "status_code": response.status_code,
            "duration_in_milliseconds": duration_in_milliseconds,
        }

        application_logger.emit_debug(
            "Incoming HTTP request responded",
            {"request": {**request_info}, "response": {**responseInfo}},
        )

        return response

    async def _safe_body_for_log(self, request: Request) -> str:
        content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
        content_length = request.headers.get("content-length", "?")

        if content_type.startswith("multipart/form-data"):
            return f"<multipart/form-data omitted, {content_length} bytes>"

        is_textual = (
            content_type == ""
            or content_type.startswith("application/json")
            or content_type.startswith("application/x-www-form-urlencoded")
            or content_type.startswith("text/")
        )
        if not is_textual:
            return f"<{content_type} omitted, {content_length} bytes>"

        body = await request.body()
        if len(body) > MAX_LOGGED_BODY_BYTES:
            return f"<body truncated, {len(body)} bytes>"
        return body.decode("utf-8", errors="replace")

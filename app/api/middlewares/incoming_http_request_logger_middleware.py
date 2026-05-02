import time

from fastapi import Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request

from app.logger.application_logger import application_logger


class IncomingHTTPRequestLoggerMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        start_time = time.perf_counter()
        request_info = {
            "method": request.method.upper(),
            "path": request.url.path,
            "query_params": dict(request.query_params.items()),
            "body": (await request.body()).decode("utf-8", errors="replace"),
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

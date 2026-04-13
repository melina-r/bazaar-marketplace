import os
import sys
import time

from fastapi import Response
from loguru import logger
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request


def setup_logging() -> None:
    environment = os.getenv("ENVIRONMENT", "development")
    level = "DEBUG" if environment == "development" else "INFO"
    logger.remove()
    logger.add(sys.stderr, level=level)
    logger.add("logs/api.log", level=level, rotation="1 MB", retention="30 days")


class IncomingHTTPRequestLoggerMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        query = f"?{request.url.query}" if request.url.query else ""
        logger.info("Request: {} {}{}", request.method, request.url.path, query)

        body = await request.body()
        if body:
            logger.debug("Request body: {}", body.decode("utf-8", errors="replace"))

        start = time.perf_counter()
        response = await call_next(request)
        duration = time.perf_counter() - start

        logger.info(
            "Response: {} {}{} {} {:.3f}s",
            request.method,
            request.url.path,
            query,
            response.status_code,
            duration,
        )

        return response

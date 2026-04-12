import sys
import os
import time
from loguru import logger
from starlette.middleware.base import BaseHTTPMiddleware


def setup_logging():
    environment = os.getenv("ENVIRONMENT", "development")
    level = "DEBUG" if environment == "development" else "INFO"
    logger.remove()
    logger.add(sys.stderr, level=level)
    logger.add("logs/api.log", level=level, rotation="1 MB", retention="30 days")


class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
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

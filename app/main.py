from fastapi import FastAPI
from app.api.routers import ping
from app.middleware.error_handler import register_error_handlers
from app.middleware.logging import LoggingMiddleware, setup_logging
from app.middleware.custom_error_api import register_custom_openapi

setup_logging()

app = FastAPI(title="bazaar-profiles", version="1.0.0")

app.add_middleware(LoggingMiddleware)
register_error_handlers(app)

app.include_router(ping.router)


@app.get("/health")
def health():
    return {"status": "ok"}


register_custom_openapi(app)

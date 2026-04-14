from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from app.api.routers.user_profile_router import router as user_profile_router
from app.middlewares.exception_handlers import register_exception_handlers
from app.middlewares.logging import IncomingHTTPRequestLoggerMiddleware, setup_logging

setup_logging()

app = FastAPI(title="bazaar-profiles", version="1.0.0")

# register_custom_openapi(app)
register_exception_handlers(app)
app.add_middleware(IncomingHTTPRequestLoggerMiddleware)

app.include_router(user_profile_router)


@app.get("/", include_in_schema=False)
def redirectRootPathToDocs() -> RedirectResponse:
    return RedirectResponse(url="/docs")


@app.get("/health-check", include_in_schema=False)
def health_check() -> dict[str, bool]:
    return {"healthy": True}

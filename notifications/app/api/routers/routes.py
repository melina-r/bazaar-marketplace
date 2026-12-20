from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from app.api.routers.devices_router import router as devices_router
from app.api.routers.health_router import router as health_router
from app.api.routers.notifications_router import router as notifications_router


def register_routes(app: FastAPI) -> None:
    @app.get("/", include_in_schema=False)
    def redirect_root_path_to_docs() -> RedirectResponse:
        return RedirectResponse(url="/docs")

    app.include_router(health_router)
    app.include_router(devices_router)
    app.include_router(notifications_router)

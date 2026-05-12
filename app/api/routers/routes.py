from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from app.api.routers.admin_router import router as admin_router
from app.api.routers.catalog_router import router as catalog_router
from app.api.routers.health_router import router as health_router
from app.api.routers.internal_router import router as internal_router
from app.api.routers.product_router import router as user_profile_router


def register_routes(app: FastAPI) -> None:
    @app.get("/", include_in_schema=False)
    def redirect_root_path_to_docs() -> RedirectResponse:
        return RedirectResponse(url="/docs")

    app.include_router(admin_router)
    app.include_router(catalog_router)
    app.include_router(health_router)
    app.include_router(internal_router)
    app.include_router(user_profile_router)

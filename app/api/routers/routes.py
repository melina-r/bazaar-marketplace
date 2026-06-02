from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from app.api.routers.admin_router import router as admin_router
from app.api.routers.fulfillment_router import router as fulfillment_router
from app.api.routers.health_router import router as health_router
from app.api.routers.internal_router import router as internal_router
from app.api.routers.metrics_router import router as metrics_router
from app.api.routers.order_router import router as order_router
from app.api.routers.sales_router import router as sales_router
from app.api.routers.user_profile_router import router as user_profile_router


def register_routes(app: FastAPI) -> None:
    @app.get("/", include_in_schema=False)
    def redirect_root_path_to_docs() -> RedirectResponse:
        return RedirectResponse(url="/docs")

    app.include_router(health_router)
    app.include_router(user_profile_router)
    app.include_router(admin_router)
    app.include_router(metrics_router)
    app.include_router(order_router)
    app.include_router(fulfillment_router)
    app.include_router(sales_router)
    app.include_router(internal_router)

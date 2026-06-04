from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from app.api.routers.health_router import router as health_router
from app.api.routers.product_review_router import router as product_review_router
from app.api.routers.seller_review_router import router as seller_review_router


def register_routes(app: FastAPI) -> None:
    @app.get("/", include_in_schema=False)
    def redirect_root_path_to_docs() -> RedirectResponse:
        return RedirectResponse(url="/docs")

    app.include_router(health_router)
    app.include_router(product_review_router)
    app.include_router(seller_review_router)

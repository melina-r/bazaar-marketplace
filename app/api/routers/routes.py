from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from app.api.routers.user_profile_router import router as user_profile_router


def register_routes(app: FastAPI) -> None:
    @app.get("/", include_in_schema=False)
    def redirectRootPathToDocs() -> RedirectResponse:
        return RedirectResponse(url="/docs")

    @app.get("/health-check", include_in_schema=False)
    def health_check() -> dict[str, bool]:
        return {"healthy": True}

    app.include_router(user_profile_router)

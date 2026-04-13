from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi


def register_custom_openapi(app: FastAPI) -> None:
    def custom_openapi() -> dict:
        if app.openapi_schema:
            return app.openapi_schema

        openapi_schema = get_openapi(
            title=app.title,
            version=app.version,
            description=app.description,
            routes=app.routes,
        )

        for path in openapi_schema.get("paths", {}).values():
            for method in path.values():
                responses = method.setdefault("responses", {})
                responses.pop("422", None)

        app.openapi_schema = openapi_schema
        return app.openapi_schema

    app.openapi = custom_openapi  # type: ignore[method-assign]

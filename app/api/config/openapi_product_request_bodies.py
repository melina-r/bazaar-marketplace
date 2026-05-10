"""Completa el OpenAPI de POST/PUT /products: el router usa Request y FastAPI no infiere el body."""

from typing import Any

from pydantic import BaseModel

from app.api.schemas.product_schemas import (
    CreateProductJsonSchema,
    CreateProductRequestSchema,
    UpdateProductJsonSchema,
    UpdateProductRequestSchema,
)


def _merge_model_into_components(
    components: dict[str, Any],
    model: type[BaseModel],
    root_schema_name: str,
) -> None:
    raw = model.model_json_schema(ref_template="#/components/schemas/{model}")
    defs = raw.pop("$defs", None) or {}
    for def_name, def_schema in defs.items():
        components.setdefault(def_name, def_schema)
    components[root_schema_name] = raw


def enrich_product_create_and_update_openapi(schema: dict[str, Any]) -> None:
    components = schema.setdefault("components", {}).setdefault("schemas", {})

    for model, name in (
        (CreateProductJsonSchema, "CreateProductJsonSchema"),
        (CreateProductRequestSchema, "CreateProductRequestSchema"),
        (UpdateProductJsonSchema, "UpdateProductJsonSchema"),
        (UpdateProductRequestSchema, "UpdateProductRequestSchema"),
    ):
        _merge_model_into_components(components, model, name)

    paths = schema.get("paths", {})

    create_op = paths.get("/products", {}).get("post")
    if create_op is not None:
        create_op["requestBody"] = {
            "required": True,
            "description": (
                "Enviar **application/json** con `imageUris` (URLs ya resueltas), "
                "o **multipart/form-data** con los mismos campos en camelCase y "
                "uno o más archivos en la parte `images`."
            ),
            "content": {
                "application/json": {
                    "schema": {"$ref": "#/components/schemas/CreateProductJsonSchema"},
                },
                "multipart/form-data": {
                    "schema": {"$ref": "#/components/schemas/CreateProductRequestSchema"},
                },
            },
        }

    update_op = paths.get("/products/{product_id}", {}).get("put")
    if update_op is not None:
        update_op["requestBody"] = {
            "required": True,
            "description": (
                "Enviar **application/json** con `imageUris` finales, "
                "o **multipart/form-data** con campos en camelCase, listas "
                "`existingImageUris` / `imageOrder` y archivos opcionales en `images`."
            ),
            "content": {
                "application/json": {
                    "schema": {"$ref": "#/components/schemas/UpdateProductJsonSchema"},
                },
                "multipart/form-data": {
                    "schema": {"$ref": "#/components/schemas/UpdateProductRequestSchema"},
                },
            },
        }

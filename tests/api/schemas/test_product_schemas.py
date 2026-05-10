from io import BytesIO

import pytest
from fastapi import UploadFile
from pydantic import ValidationError

from app.api.schemas.product_schemas import (
    CreateProductRequestSchema,
    UpdateProductRequestSchema,
)
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus


def _upload() -> UploadFile:
    return UploadFile(filename="img.jpg", file=BytesIO(b"fake"))


def _create_payload(**overrides: object) -> dict:
    base = {
        "category": ProductCategory.ELECTRONICS,
        "title": "Smartphone",
        "description": "A brand new smartphone with amazing features.",
        "unit_price": 499.99,
        "initial_stock": 10,
        "status": ProductStatus.ACTIVE,
        "images": [_upload()],
    }
    base.update(overrides)
    return base


def _update_payload(**overrides: object) -> dict:
    base = {
        "category": ProductCategory.ELECTRONICS,
        "title": "Smartphone",
        "description": "A brand new smartphone with amazing features.",
        "existing_image_uris": ["https://example.com/img1.jpg"],
        "image_order": [],
        "unit_price": 499.99,
        "stock": 5,
        "status": ProductStatus.ACTIVE,
        "images": [],
    }
    base.update(overrides)
    return base


class TestCreateProductRequestSchemaRejectsBool:
    def test_unit_price_as_bool_raises(self) -> None:
        with pytest.raises(ValidationError, match="must be a number, not a boolean"):
            CreateProductRequestSchema.model_validate(_create_payload(unit_price=True))

    def test_initial_stock_as_bool_raises(self) -> None:
        with pytest.raises(ValidationError, match="must be a number, not a boolean"):
            CreateProductRequestSchema.model_validate(_create_payload(initial_stock=False))


class TestUpdateProductRequestSchemaRejectsBool:
    def test_unit_price_as_bool_raises(self) -> None:
        with pytest.raises(ValidationError, match="must be a number, not a boolean"):
            UpdateProductRequestSchema.model_validate(_update_payload(unit_price=True))

    def test_stock_as_bool_raises(self) -> None:
        with pytest.raises(ValidationError, match="must be a number, not a boolean"):
            UpdateProductRequestSchema.model_validate(_update_payload(stock=True))

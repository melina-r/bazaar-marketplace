from typing import Annotated

from fastapi import APIRouter, Query, Request, status
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError as PydanticValidationError
from starlette.datastructures import UploadFile

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.image_storage import ImageStorageDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.product_schemas import (
    CreateProductJsonSchema,
    CreateProductRequestSchema,
    MultipleProductsResponseSchema,
    ProductResponseSchema,
    SingleProductResponseSchema,
    UpdateProductJsonSchema,
    UpdateProductRequestSchema,
)
from app.exceptions.invalid_input_error import InvalidInputError
from app.services.models.create_product_data import CreateProductData
from app.services.models.product_category import ProductCategory
from app.services.models.product_status import ProductStatus
from app.services.models.update_product_data import UpdateProductData
from app.services.product_service import ProductService
from app.storage.image_orchestration import (
    upload_images_for_create,
    upload_images_for_update,
)

router = APIRouter(tags=["Products"])


def _json_request(content_type: str | None) -> bool:
    if not content_type:
        return False
    return "application/json" in content_type.lower().split(";")[0]


def _create_product_data(
    *,
    category: ProductCategory,
    title: str,
    description: str,
    image_uris: list[str],
    unit_price: float,
    initial_stock: int,
    status: ProductStatus,
) -> CreateProductData:
    try:
        return CreateProductData(
            category=category,
            title=title,
            description=description,
            image_uris=image_uris,
            unit_price=unit_price,
            initial_stock=initial_stock,
            status=status,
        )
    except ValueError as exc:
        raise InvalidInputError(str(exc)) from exc


def _update_product_data(
    *,
    category: ProductCategory,
    title: str,
    description: str,
    image_uris: list[str],
    unit_price: float,
    stock: int,
    status: ProductStatus,
) -> UpdateProductData:
    try:
        return UpdateProductData(
            category=category,
            title=title,
            description=description,
            image_uris=image_uris,
            unit_price=unit_price,
            stock=stock,
            status=status,
        )
    except ValueError as exc:
        raise InvalidInputError(str(exc)) from exc


async def _parse_create_multipart(request: Request) -> CreateProductRequestSchema:
    form = await request.form()
    images = [v for v in form.getlist("images") if isinstance(v, UploadFile)]
    payload: dict = {"images": images}
    for key, val in form.multi_items():
        if isinstance(val, UploadFile) or key == "images":
            continue
        payload[key] = val
    try:
        return CreateProductRequestSchema.model_validate(payload)
    except PydanticValidationError as exc:
        raise RequestValidationError(exc.errors()) from exc


async def _parse_update_multipart(request: Request) -> UpdateProductRequestSchema:
    form = await request.form()
    images = [v for v in form.getlist("images") if isinstance(v, UploadFile)]
    existing = [str(v) for v in form.getlist("existingImageUris") if not isinstance(v, UploadFile)]
    image_order = [str(v) for v in form.getlist("imageOrder") if not isinstance(v, UploadFile)]
    payload: dict = {
        "existingImageUris": existing,
        "imageOrder": image_order,
        "images": images,
    }
    for key, val in form.multi_items():
        if isinstance(val, UploadFile):
            continue
        if key in ("images", "existingImageUris", "imageOrder"):
            continue
        payload[key] = val
    try:
        return UpdateProductRequestSchema.model_validate(payload)
    except PydanticValidationError as exc:
        raise RequestValidationError(exc.errors()) from exc


@router.post(
    "/products",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new product",
)
async def create_product(
    request: Request,
    db_session: DBSessionDependency,
    user: UserDependency,
    image_storage: ImageStorageDependency,
) -> SingleProductResponseSchema:
    if _json_request(request.headers.get("content-type")):
        try:
            json_payload = CreateProductJsonSchema.model_validate(await request.json())
        except PydanticValidationError as exc:
            raise RequestValidationError(exc.errors()) from exc
        image_uris = [str(uri) for uri in json_payload.image_uris]
        product_data = _create_product_data(
            category=json_payload.category,
            title=json_payload.title,
            description=json_payload.description,
            image_uris=image_uris,
            unit_price=json_payload.unit_price,
            initial_stock=json_payload.initial_stock,
            status=json_payload.status,
        )
    else:
        form_payload = await _parse_create_multipart(request)
        image_uris = upload_images_for_create(
            image_storage,
            form_payload.images,
            profile_id=user.profile_id(),
        )
        product_data = _create_product_data(
            category=form_payload.category,
            title=form_payload.title,
            description=form_payload.description,
            image_uris=image_uris,
            unit_price=form_payload.unit_price,
            initial_stock=form_payload.initial_stock,
            status=form_payload.status,
        )

    product = ProductService(db_session).create_product(user, product_data)
    return SingleProductResponseSchema(data=ProductResponseSchema.from_product(product))


@router.put(
    "/products/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Update an existing product",
)
async def update_product(
    request: Request,
    db_session: DBSessionDependency,
    user: UserDependency,
    image_storage: ImageStorageDependency,
    product_id: int,
) -> SingleProductResponseSchema:
    if _json_request(request.headers.get("content-type")):
        try:
            json_payload = UpdateProductJsonSchema.model_validate(await request.json())
        except PydanticValidationError as exc:
            raise RequestValidationError(exc.errors()) from exc
        image_uris = [str(u) for u in json_payload.image_uris]
        update_data = _update_product_data(
            category=json_payload.category,
            title=json_payload.title,
            description=json_payload.description,
            image_uris=image_uris,
            unit_price=json_payload.unit_price,
            stock=json_payload.stock,
            status=json_payload.status,
        )
    else:
        form_payload = await _parse_update_multipart(request)
        image_uris = upload_images_for_update(
            image_storage,
            images=form_payload.images,
            existing_image_uris=[str(uri) for uri in form_payload.existing_image_uris],
            image_order=form_payload.image_order,
            profile_id=user.profile_id(),
        )
        update_data = _update_product_data(
            category=form_payload.category,
            title=form_payload.title,
            description=form_payload.description,
            image_uris=image_uris,
            unit_price=form_payload.unit_price,
            stock=form_payload.stock,
            status=form_payload.status,
        )

    product = ProductService(db_session).update_product(user, product_id, update_data)
    return SingleProductResponseSchema(data=ProductResponseSchema.from_product(product))


@router.get(
    "/products/me",
    status_code=status.HTTP_200_OK,
    summary="Get products of the authenticated user",
)
def get_products_of_user(
    db_session: DBSessionDependency,
    user: UserDependency,
) -> MultipleProductsResponseSchema:
    products = ProductService(db_session).get_products_of_user(user)
    return MultipleProductsResponseSchema(
        data=[ProductResponseSchema.from_product(product) for product in products],
    )


@router.get(
    "/products/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Get a product by id",
)
def get_product(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_id: int,
) -> SingleProductResponseSchema:
    product = ProductService(db_session).get_product_by_product_id(user, product_id)
    return SingleProductResponseSchema(data=ProductResponseSchema.from_product(product))


@router.get(
    "/products",
    status_code=status.HTTP_200_OK,
    summary="Bulk-fetch products by id",
    description=(
        "Returns the products matching the requested IDs, regardless of status. "
        "IDs that do not exist are silently omitted. "
        "At least one `ids` value is required."
    ),
)
def get_products(
    db_session: DBSessionDependency,
    user: UserDependency,
    ids: Annotated[list[int] | None, Query(min_length=1)] = None,
) -> MultipleProductsResponseSchema:
    products = ProductService(db_session).get_products_by_product_ids(user, ids)
    return MultipleProductsResponseSchema(
        data=[ProductResponseSchema.from_product(product) for product in products],
    )

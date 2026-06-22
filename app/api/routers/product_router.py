from math import ceil
from typing import Annotated

from fastapi import APIRouter, Form, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.image_storage import ImageStorageDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.catalog_schemas import ProductListItemResponseSchema, ProductListResponseSchema
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.api.schemas.product_schemas import (
    CreateProductRequestSchema,
    MultipleProductsResponseSchema,
    ProductResponseSchema,
    SingleProductResponseSchema,
    UpdateProductRequestSchema,
)
from app.services.models.create_product_data import CreateProductData
from app.services.models.update_product_data import UpdateProductData
from app.services.product_service import ProductService
from app.storage.image_orchestration import (
    upload_images_for_create,
    upload_images_for_update,
)

router = APIRouter(tags=["Products"])


@router.post(
    "/products",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new product",
)
def create_product(
    db_session: DBSessionDependency,
    user: UserDependency,
    image_storage: ImageStorageDependency,
    product_data: Annotated[CreateProductRequestSchema, Form()],
) -> SingleProductResponseSchema:
    image_uris = upload_images_for_create(
        image_storage,
        product_data.images,
        profile_id=user.profile_id(),
    )
    product = ProductService(db_session).create_product(
        user,
        CreateProductData(
            category=product_data.category,
            title=product_data.title,
            description=product_data.description,
            image_uris=image_uris,
            unit_price=product_data.unit_price,
            initial_stock=product_data.initial_stock,
            status=product_data.status,
        ),
    )
    return SingleProductResponseSchema(data=ProductResponseSchema.from_product(product))


@router.put(
    "/products/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Update an existing product",
)
def update_product(
    db_session: DBSessionDependency,
    user: UserDependency,
    image_storage: ImageStorageDependency,
    product_id: int,
    product_data: Annotated[UpdateProductRequestSchema, Form()],
) -> SingleProductResponseSchema:
    image_uris = upload_images_for_update(
        image_storage,
        images=product_data.images,
        existing_image_uris=[str(uri) for uri in product_data.existing_image_uris],
        image_order=product_data.image_order,
        profile_id=user.profile_id(),
    )
    product = ProductService(db_session).update_product(
        user,
        product_id,
        UpdateProductData(
            category=product_data.category,
            title=product_data.title,
            description=product_data.description,
            image_uris=image_uris,
            unit_price=product_data.unit_price,
            stock=product_data.stock,
            status=product_data.status,
        ),
    )
    return SingleProductResponseSchema(data=ProductResponseSchema.from_product(product))


@router.get(
    "/products/seller/{seller_id}",
    status_code=status.HTTP_200_OK,
    summary="List the active, in-stock products published by a given seller",
)
def get_seller_listings(
    db_session: DBSessionDependency,
    seller_id: str,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
) -> ProductListResponseSchema:
    products, total = ProductService(db_session).get_seller_listings(
        seller_id=seller_id,
        page=page,
        page_size=page_size,
    )

    total_pages = ceil(total / page_size) if total > 0 else 0
    return ProductListResponseSchema(
        data=[ProductListItemResponseSchema.from_product(product) for product in products],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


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

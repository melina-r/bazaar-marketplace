from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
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

router = APIRouter(tags=["Products"])


@router.post(
    "/products",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new product",
)
def create_product(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_data: CreateProductRequestSchema,
) -> SingleProductResponseSchema:
    product = ProductService(db_session).create_product(
        user,
        CreateProductData(
            title=product_data.title,
            description=product_data.description,
            category=product_data.category,
            image_uris=[str(uri) for uri in product_data.image_uris],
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
    product_id: int,
    product_data: UpdateProductRequestSchema,
) -> SingleProductResponseSchema:
    product = ProductService(db_session).update_product(
        user,
        product_id,
        UpdateProductData(
            category=product_data.category,
            title=product_data.title,
            description=product_data.description,
            image_uris=[str(uri) for uri in product_data.image_uris],
            unit_price=product_data.unit_price,
            stock=product_data.stock,
            status=product_data.status,
        ),
    )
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

from math import ceil
from typing import Annotated

from fastapi import APIRouter, status
from fastapi.params import Query

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.admin_schemas import (
    AdminProductResponseSchema,
    AdminUpdateProductRequestSchema,
    MultipleAdminProductsResponseSchema,
    ProductStatusHistoryRecordSchema,
    ProductStatusHistoryResponseSchema,
    SingleAdminProductResponseSchema,
)
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.exceptions.permissions_error import PermissionsError
from app.services.models.admin_update_product_data import AdminUpdateProductData
from app.services.product_service import ProductService

router = APIRouter(tags=["Admin"])


@router.put(
    "/admin/products/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Admin update a product",
)
def update_product(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_id: int,
    product_data: AdminUpdateProductRequestSchema,
) -> SingleAdminProductResponseSchema:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    product = ProductService(db_session).admin_update_product(
        user,
        product_id,
        AdminUpdateProductData(
            category=product_data.category,
            title=product_data.title,
            description=product_data.description,
            image_uris=[str(uri) for uri in product_data.image_uris],
            unit_price=product_data.unit_price,
            stock=product_data.stock,
            status=product_data.status,
            admin_status=product_data.admin_status,
        ),
    )
    return SingleAdminProductResponseSchema(data=AdminProductResponseSchema.from_product(product))


@router.get(
    "/admin/products/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Admin get a product by id",
)
def get_product_by_id(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_id: int,
) -> SingleAdminProductResponseSchema:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    product = ProductService(db_session).admin_get_product_by_product_id(user, product_id)
    return SingleAdminProductResponseSchema(data=AdminProductResponseSchema.from_product(product))


@router.get(
    "/admin/products",
    status_code=status.HTTP_200_OK,
    summary="Admin get all products",
)
def get_all_products(
    db_session: DBSessionDependency,
    user: UserDependency,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
    query: Annotated[str | None, Query(min_length=1, max_length=120)] = None,
) -> MultipleAdminProductsResponseSchema:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    products, total = ProductService(db_session).admin_get_products(
        user, page, page_size, query=query
    )

    total_pages = ceil(total / page_size) if total > 0 else 0
    return MultipleAdminProductsResponseSchema(
        data=[AdminProductResponseSchema.from_product(product) for product in products],
        pagination=PaginationResponseSchema(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_more=page < total_pages,
        ),
    )


@router.get(
    "/admin/products/{product_id}/status-history",
    status_code=status.HTTP_200_OK,
    summary="Admin get product status history",
)
def get_product_status_history(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_id: int,
) -> ProductStatusHistoryResponseSchema:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    return ProductStatusHistoryResponseSchema(
        data=[
            ProductStatusHistoryRecordSchema.from_status_history_record(record)
            for record in ProductService(db_session).admin_get_product_status_history(
                user, product_id
            )
        ]
    )

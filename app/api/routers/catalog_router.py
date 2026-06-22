from math import ceil
from typing import Annotated

from fastapi import APIRouter, Query, status
from fastapi.params import Depends

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import get_optional_user
from app.api.schemas.catalog_schemas import ProductListItemResponseSchema, ProductListResponseSchema
from app.api.schemas.pagination_response_schemas import PaginationResponseSchema
from app.services.models.catalog_sort import CatalogSort
from app.services.models.product_category import ProductCategory
from app.services.models.user import User
from app.services.product_service import ProductService

router = APIRouter(tags=["Catalog"])


@router.get(
    "/catalog",
    status_code=status.HTTP_200_OK,
    summary="Browse the catalog with filters, search and pagination",
)
def get_catalog(
    db_session: DBSessionDependency,
    user: Annotated[User | None, Depends(get_optional_user)] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
    search_term: Annotated[
        str | None,
        Query(min_length=1, max_length=120, alias="searchTerm"),
    ] = None,
    categories: Annotated[list[ProductCategory] | None, Query()] = None,
    min_price: Annotated[float | None, Query(ge=0, alias="minPrice")] = None,
    max_price: Annotated[float | None, Query(ge=0, alias="maxPrice")] = None,
    sort: Annotated[CatalogSort | None, Query()] = None,
) -> ProductListResponseSchema:
    products, total = ProductService(db_session).get_catalog(
        user=user,
        page=page,
        page_size=page_size,
        search_term=search_term,
        categories=categories,
        min_price=min_price,
        max_price=max_price,
        sort=sort,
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

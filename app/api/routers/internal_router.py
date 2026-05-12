from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.exceptions.permissions_error import PermissionsError
from app.services.models.user_role import UserRole
from app.services.product_service import ProductService

router = APIRouter(tags=["Internal"])


@router.post(
    "/internal/user-profiles/{seller_id}/block",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Block a seller and all their products",
)
def block_seller(
    db_session: DBSessionDependency,
    user: UserDependency,
    seller_id: str,
) -> None:
    if user.role() != UserRole.ADMIN:
        raise PermissionsError("You do not have permission to access this resource")

    ProductService(db_session).block_seller(user, seller_id)


@router.post(
    "/internal/user-profiles/{seller_id}/activate",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Activate a seller and all their products",
)
def activate_seller(
    db_session: DBSessionDependency,
    user: UserDependency,
    seller_id: str,
) -> None:
    if user.role() != UserRole.ADMIN:
        raise PermissionsError("You do not have permission to access this resource")

    ProductService(db_session).activate_seller(user, seller_id)


# @router.put(
#     "/internal/products/{product_id}",
#     status_code=status.HTTP_200_OK,
#     summary="Admin update a product",
# )
# def update_product(
#     db_session: DBSessionDependency,
#     user: UserDependency,
#     product_id: int,
#     product_data: AdminUpdateProductRequestSchema,
# ) -> SingleAdminProductResponseSchema:
#     if user.role() != UserRole.ADMIN:
#         raise PermissionsError("You do not have permission to access this resource")

#     product = ProductService(db_session).admin_update_product(
#         user,
#         product_id,
#         AdminUpdateProductData(
#             category=product_data.category,
#             title=product_data.title,
#             description=product_data.description,
#             image_uris=[str(uri) for uri in product_data.image_uris],
#             unit_price=product_data.unit_price,
#             stock=product_data.stock,
#             status=product_data.status,
#             admin_status=product_data.admin_status,
#         ),
#     )
#     return SingleAdminProductResponseSchema(data=AdminProductResponseSchema.from_product(product))


# @router.get(
#     "/admin/products/{product_id}",
#     status_code=status.HTTP_200_OK,
#     summary="Admin get a product by id",
# )
# def get_product_by_id(
#     db_session: DBSessionDependency,
#     user: UserDependency,
#     product_id: int,
# ) -> SingleAdminProductResponseSchema:
#     if user.role() != UserRole.ADMIN:
#         raise PermissionsError("You do not have permission to access this resource")

#     product = ProductService(db_session).admin_get_product_by_product_id(user, product_id)
#     return SingleAdminProductResponseSchema(data=AdminProductResponseSchema.from_product(product))


# @router.get(
#     "/admin/products",
#     status_code=status.HTTP_200_OK,
#     summary="Admin get all products",
# )
# def get_all_products(
#     db_session: DBSessionDependency,
#     user: UserDependency,
#     page: Annotated[int, Query(ge=1)] = 1,
#     page_size: Annotated[int, Query(ge=1, le=50, alias="pageSize")] = 20,
# ) -> MultipleAdminProductsResponseSchema:
#     if user.role() != UserRole.ADMIN:
#         raise PermissionsError("You do not have permission to access this resource")

#     products, total = ProductService(db_session).admin_get_products(user, page, page_size)

#     total_pages = ceil(total / page_size) if total > 0 else 0
#     return MultipleAdminProductsResponseSchema(
#         data=[AdminProductResponseSchema.from_product(product) for product in products],
#         pagination=PaginationResponseSchema(
#             page=page,
#             page_size=page_size,
#             total=total,
#             total_pages=total_pages,
#             has_more=page < total_pages,
#         ),
#     )

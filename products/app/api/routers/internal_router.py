from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.internal_schemas import StockLockRequestSchema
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


@router.post(
    "/internal/products/stock-locks",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Reserve stock for an order",
)
def lock_stock(
    db_session: DBSessionDependency,
    stock_lock_request: StockLockRequestSchema,
) -> None:
    ProductService(db_session).lock_stock(
        stock_lock_request.order_id,
        [(item.product_id, item.quantity) for item in stock_lock_request.items],
    )


@router.delete(
    "/internal/products/stock-locks/{orderId}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Release stock for an order",
)
def release_stock(
    db_session: DBSessionDependency,
    orderId: int,
) -> None:
    ProductService(db_session).release_stock(orderId)

from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.wishlist_schemas import (
    AddWishlistItemRequestSchema,
    WishlistItemResponseSchema,
    WishlistItemsResponseSchema,
)
from app.services.models.add_wishlist_item_data import AddWishlistItemData
from app.services.wishlist_service import WishlistService

router = APIRouter(tags=["Wishlist"])


def _to_response(items: list) -> WishlistItemsResponseSchema:
    return WishlistItemsResponseSchema.from_wishlist_items(items)


@router.get(
    "/wishlist/me",
    status_code=status.HTTP_200_OK,
    summary="Retrieve the wishlist of the authenticated user",
)
def get_my_wishlist(
    db_session: DBSessionDependency,
    user: UserDependency,
) -> WishlistItemsResponseSchema:
    wishlist_items = WishlistService(db_session).list_items(user)
    return _to_response(wishlist_items)


@router.post(
    "/wishlist/me/items",
    status_code=status.HTTP_201_CREATED,
    summary="Add a new item to the wishlist",
)
def add_wishlist_item(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_data: AddWishlistItemRequestSchema,
) -> WishlistItemsResponseSchema:
    wishlist_item = WishlistService(db_session).add_item(
        user,
        AddWishlistItemData(
            product_id=product_data.product_id
        ),
    )
    wishlist_items = WishlistService(db_session).list_items(user)
    return _to_response(wishlist_items)


@router.delete(
    "/wishlist/me/items/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove an item from the wishlist",
)
def remove_wishlist_item(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_id: str,
) -> WishlistItemsResponseSchema:
    wishlist_items = WishlistService(db_session).remove_item(user, product_id)
    return _to_response(wishlist_items)
    
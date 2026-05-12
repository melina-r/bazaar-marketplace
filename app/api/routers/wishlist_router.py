from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.products_client import ProductsServiceDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.wishlist_schemas import (
    AddWishlistItemRequestSchema,
    WishlistItemsEnrichedResponseSchema,
    WishlistItemsResponseSchema,
)
from app.services.models.add_wishlist_item_data import AddWishlistItemData
from app.services.wishlist_service import WishlistService

router: APIRouter = APIRouter(tags=["Wishlist"])


@router.get(
    "/wishlists/me",
    status_code=status.HTTP_200_OK,
    summary="Retrieve the wishlist of the authenticated user",
)
def get_my_wishlist(
    db_session: DBSessionDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
) -> WishlistItemsResponseSchema:
    wishlist_items = WishlistService(db_session, products_service).list_items(user)
    return WishlistItemsResponseSchema.from_wishlist_items(wishlist_items)


@router.get(
    "/wishlists/me/items",
    status_code=status.HTTP_200_OK,
    summary="Retrieve the items's details in the wishlist of the authenticated user",
)
def get_my_wishlist_items(
    db_session: DBSessionDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
) -> WishlistItemsEnrichedResponseSchema:
    wishlist_items = WishlistService(db_session, products_service).list_items_enriched(user)
    return WishlistItemsEnrichedResponseSchema.from_wishlist_item_views(wishlist_items)


@router.post(
    "/wishlists/me/items",
    status_code=status.HTTP_201_CREATED,
    summary="Add a new item to the wishlist",
)
def add_wishlist_item(
    db_session: DBSessionDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
    product_data: AddWishlistItemRequestSchema,
) -> WishlistItemsResponseSchema:
    _ = WishlistService(db_session, products_service).add_item(
        user,
        AddWishlistItemData(product_id=product_data.product_id),
    )
    wishlist_items = WishlistService(db_session, products_service).list_items(user)
    return WishlistItemsResponseSchema.from_wishlist_items(wishlist_items)


@router.delete(
    "/wishlists/me/items/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove an item from the wishlist",
    response_model=WishlistItemsResponseSchema,
)
def remove_wishlist_item(
    db_session: DBSessionDependency,
    user: UserDependency,
    product_id: str,
    products_service: ProductsServiceDependency,
) -> WishlistItemsResponseSchema:
    wishlist_items = WishlistService(db_session, products_service).remove_item(user, product_id)
    return WishlistItemsResponseSchema.from_wishlist_items(wishlist_items)

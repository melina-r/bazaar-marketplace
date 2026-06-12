from fastapi import APIRouter, status

from app.api.dependencies.database import MongoDatabaseDependency
from app.api.dependencies.products_client import ProductsServiceDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.cart_schemas import (
    AddCartItemRequestSchema,
    CartItemsResponseSchema,
    UpdateCartItemRequestSchema,
)
from app.services.cart_service import CartService
from app.services.models.add_cart_item_data import AddCartItemData
from app.services.models.cart_item_view import CartItemView
from app.services.models.update_cart_item_data import UpdateCartItemData

router = APIRouter(tags=["Cart"])


def _to_response(items: list[CartItemView]) -> CartItemsResponseSchema:
    return CartItemsResponseSchema.from_views(items)


@router.get(
    "/carts/me",
    status_code=status.HTTP_200_OK,
    summary="Retrieve the cart of the authenticated user",
)
def get_my_cart(
    database: MongoDatabaseDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
) -> CartItemsResponseSchema:
    return _to_response(CartService(database, products_service).list_items(user))


@router.post(
    "/carts/me/items",
    status_code=status.HTTP_201_CREATED,
    summary="Add an item to the authenticated user's cart",
)
def add_item_to_my_cart(
    database: MongoDatabaseDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
    item_data: AddCartItemRequestSchema,
) -> CartItemsResponseSchema:
    items = CartService(database, products_service).add_item(
        user,
        AddCartItemData(
            product_id=item_data.product_id,
            quantity=item_data.quantity,
        ),
    )
    return _to_response(items)


@router.put(
    "/carts/me/items/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Update the quantity of an item in the authenticated user's cart",
)
def update_item_in_my_cart(
    database: MongoDatabaseDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
    product_id: str,
    item_data: UpdateCartItemRequestSchema,
) -> CartItemsResponseSchema:
    items = CartService(database, products_service).update_item_quantity(
        user,
        product_id,
        UpdateCartItemData(quantity=item_data.quantity),
    )
    return _to_response(items)


@router.delete(
    "/carts/me/items/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Remove an item from the authenticated user's cart",
)
def remove_item_from_my_cart(
    database: MongoDatabaseDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
    product_id: str,
) -> CartItemsResponseSchema:
    items = CartService(database, products_service).remove_item(user, product_id)
    return _to_response(items)


@router.delete(
    "/carts/me",
    status_code=status.HTTP_200_OK,
    summary="Empty the authenticated user's cart",
)
def clear_my_cart(
    database: MongoDatabaseDependency,
    products_service: ProductsServiceDependency,
    user: UserDependency,
) -> CartItemsResponseSchema:
    items = CartService(database, products_service).clear_cart(user)
    return _to_response(items)


@router.delete(
    "/internal/carts/{user_profile_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Empty the cart of a user by their profile ID (internal use)",
)
def clear_cart_by_profile_id(
    database: MongoDatabaseDependency,
    products_service: ProductsServiceDependency,
    user_profile_id: str,
) -> None:
    CartService(database, products_service).clear_cart_by_profile_id(user_profile_id)

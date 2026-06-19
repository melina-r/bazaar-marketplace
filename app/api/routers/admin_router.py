from typing import Annotated

from fastapi import APIRouter, Query, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.products_client import ProductsServiceDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.user_profile_schemas import (
    FullDataUserProfileResponseSchema,
    MultipleUserProfilesResponseSchema,
)
from app.exceptions.permissions_error import PermissionsError
from app.services.user_profile_service import UserProfileService

router = APIRouter(tags=["Admin"])


@router.get(
    "/admin/user-profiles",
    status_code=status.HTTP_200_OK,
    summary="Get a paginated list of user profiles (Admin only)",
    response_description=(
        "Paginated payload: `data` is this page; `page`/`pageSize` echo the request; "
        "`count` is the total row count (derive total pages client-side)."
    ),
)
def admin_get_user_profiles(
    db_session: DBSessionDependency,
    user: UserDependency,
    page: Annotated[int, Query(ge=1, description="Page index (1-based).")] = 1,
    page_size: Annotated[
        int,
        Query(
            ge=1,
            le=50,
            alias="pageSize",
            description="Page size. Total pages ≈ ceil(count / pageSize).",
        ),
    ] = 20,
    # add user name and email filters
    name: Annotated[
        str | None,
        Query(
            description=(
                "Filter by first name, last name, or full name "
                "(e.g. 'Juan', 'Perez' or 'Juan Perez')."
            ),
        ),
    ] = None,
    email: Annotated[
        str | None,
        Query(description="Filter by email."),
    ] = None,
    # name and email, when both provided, are combined with OR (name matches OR email matches)
) -> MultipleUserProfilesResponseSchema:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    admin_page = UserProfileService(db_session).admin_get_user_profiles(
        user,
        page,
        page_size,
        name,
        email,
    )
    return MultipleUserProfilesResponseSchema(
        data=[
            FullDataUserProfileResponseSchema.from_user_profile(user_profile)
            for user_profile in admin_page.profiles
        ],
        page=page,
        page_size=page_size,
        count=admin_page.total_count,
    )


@router.post(
    "/admin/user-profiles/{user_profile_id}/block",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Block a user profile (Admin only)",
)
def admin_block_user_profile(
    user_profile_id: int,
    db_session: DBSessionDependency,
    user: UserDependency,
    products_service: ProductsServiceDependency,
) -> None:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    UserProfileService(db_session).admin_block_user_profile(user, user_profile_id)
    products_service.block_user_products(user, user_profile_id)


@router.post(
    "/admin/user-profiles/{user_profile_id}/activate",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Activate a user profile (Admin only)",
)
def admin_activate_user_profile(
    user_profile_id: int,
    db_session: DBSessionDependency,
    user: UserDependency,
    products_service: ProductsServiceDependency,
) -> None:
    if not user.is_admin():
        raise PermissionsError("You do not have permission to access this resource")

    UserProfileService(db_session).admin_activate_user_profile(user, user_profile_id)
    products_service.activate_user_products(user, user_profile_id)

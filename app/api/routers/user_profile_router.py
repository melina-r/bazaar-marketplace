from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.user import UserDependency
from app.api.schemas.user_profile_schemas import (
    CreateUserProfileRequestSchema,
    FullDataUserProfileResponseSchema,
    PublicUserProfileResponseSchema,
    SingleUserProfileResponseSchema,
    UpdateUserProfileRequestSchema,
)
from app.services.models.create_user_profile_data import CreateUserProfileData
from app.services.models.update_user_profile_data import UpdateUserProfileData
from app.services.user_profile_service import UserProfileService

router = APIRouter(tags=["User Profile"])


@router.post(
    "/user-profiles",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new user profile",
)
def create_user_profile(
    db_session: DBSessionDependency,
    user: UserDependency,
    user_profile_data: CreateUserProfileRequestSchema,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).create_user_profile(
        user,
        CreateUserProfileData(
            username=user_profile_data.username,
            email=user_profile_data.email,
            first_name=user_profile_data.first_name,
            last_name=user_profile_data.last_name,
            image_uri=user_profile_data.image_uri,
            dni=user_profile_data.dni,
            location=user_profile_data.location,
        ),
    )
    return SingleUserProfileResponseSchema(
        data=FullDataUserProfileResponseSchema.from_user_profile(user_profile)
    )


@router.put(
    "/user-profiles/{user_profile_id}",
    status_code=status.HTTP_200_OK,
    summary="Update a user profile by ID",
)
def update_user_profile(
    db_session: DBSessionDependency,
    user: UserDependency,
    user_profile_id: int,
    user_profile_data: UpdateUserProfileRequestSchema,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).update_user_profile(
        user,
        user_profile_id,
        UpdateUserProfileData(
            username=user_profile_data.username,
            email=user_profile_data.email,
            first_name=user_profile_data.first_name,
            last_name=user_profile_data.last_name,
            image_uri=user_profile_data.image_uri,
            dni=user_profile_data.dni,
            location=user_profile_data.location,
        ),
    )
    return SingleUserProfileResponseSchema(
        data=FullDataUserProfileResponseSchema.from_user_profile(user_profile)
    )


@router.get(
    "/user-profiles/me",
    status_code=status.HTTP_200_OK,
    summary="Retrieve the user profile of the authenticated user",
)
def get_user_profile_by_user_id(
    db_session: DBSessionDependency,
    user_id: UserDependency,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).get_user_profile_by_user_id(user_id)
    return SingleUserProfileResponseSchema(
        data=FullDataUserProfileResponseSchema.from_user_profile(user_profile)
    )


@router.get(
    "/user-profiles/{user_profile_id}",
    status_code=status.HTTP_200_OK,
    summary="Retrieve a user profile by ID",
)
def get_user_profile_by_user_profile_id(
    db_session: DBSessionDependency,
    user_id: UserDependency,
    user_profile_id: int,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).get_user_profile_by_user_profile_id(
        user_id,
        user_profile_id,
    )
    return SingleUserProfileResponseSchema(
        data=PublicUserProfileResponseSchema.from_user_profile(user_profile)
    )

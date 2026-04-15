from fastapi import APIRouter, status

from app.api.schemas.user_profile_schemas import (
    CreateUserProfileRequestSchema,
    SingleUserProfileResponseSchema,
    UpdateUserProfileRequestSchema,
    UserProfileResponseSchema,
)
from app.dependencies.database import DBSessionDependency
from app.models.create_user_profile_data import CreateUserProfileData
from app.models.update_user_profile_data import UpdateUserProfileData
from app.services.user_profile_service import UserProfileService

router = APIRouter(tags=["User Profile"])


@router.post(
    "/user-profiles",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new user profile",
)
def create_user_profile(
    user_profile_data: CreateUserProfileRequestSchema,
    db_session: DBSessionDependency,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).create_user_profile(
        CreateUserProfileData(
            username=user_profile_data.username,
            first_name=user_profile_data.first_name,
            last_name=user_profile_data.last_name,
            image_uri=user_profile_data.image_uri,
            dni=user_profile_data.dni,
            location=user_profile_data.location,
        )
    )
    return SingleUserProfileResponseSchema(
        data=UserProfileResponseSchema.from_user_profile(user_profile)
    )


@router.patch(
    "/user-profiles/{user_profile_id}",
    status_code=status.HTTP_200_OK,
    summary="Update a user profile by ID",
)
def update_user_profile(
    user_profile_id: int,
    user_profile_data: UpdateUserProfileRequestSchema,
    db_session: DBSessionDependency,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).update_user_profile(
        user_profile_id,
        UpdateUserProfileData(
            username=user_profile_data.username,
            first_name=user_profile_data.first_name,
            last_name=user_profile_data.last_name,
            image_uri=user_profile_data.image_uri,
            dni=user_profile_data.dni,
            location=user_profile_data.location,
        ),
    )
    return SingleUserProfileResponseSchema(
        data=UserProfileResponseSchema.from_user_profile(user_profile)
    )


@router.get(
    "/user-profiles/{user_profile_id}",
    status_code=status.HTTP_200_OK,
    summary="Retrieve a user profile by ID",
)
def get_user_profile(
    user_profile_id: int,
    db_session: DBSessionDependency,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).get_user_profile(user_profile_id)
    return SingleUserProfileResponseSchema(
        data=UserProfileResponseSchema.from_user_profile(user_profile)
    )

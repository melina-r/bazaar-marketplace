from fastapi import APIRouter, Header, status

from app.api.schemas.error_response import ErrorResponse
from app.api.schemas.user_profile_schemas import (
    CreateUserProfileRequestSchema,
    SingleUserProfileResponseSchema,
    UserProfileResponseSchema,
)
from app.dependencies.database import DBSessionDependency
from app.models.create_user_profile_data import CreateUserProfileData
from app.services.user_profile_service import UserProfileService

router = APIRouter(tags=["User Profile"])


@router.post(
    "/user-profiles",
    status_code=status.HTTP_201_CREATED,
    summary="Create a new user profile",
    responses={
        status.HTTP_409_CONFLICT: {
            "model": ErrorResponse,
            "description": "User profile already exists for this X-End-User-Id",
            "content": {"application/problem+json": {}},
        },
    },
)
def create_user_profile(
    user_profile_data: CreateUserProfileRequestSchema,
    db_session: DBSessionDependency,
    x_end_user_id: str = Header(..., alias="X-End-User-Id"),
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).create_user_profile(
        CreateUserProfileData(
            auth_user_id=x_end_user_id,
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


@router.get(
    "/user-profiles/me",
    status_code=status.HTTP_200_OK,
    summary="Retrieve my user profile",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "User profile not found for this X-End-User-Id",
            "content": {"application/problem+json": {}},
        },
    },
)
def get_my_user_profile(
    db_session: DBSessionDependency,
    x_end_user_id: str = Header(..., alias="X-End-User-Id"),
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).get_user_profile_by_auth_user_id(x_end_user_id)
    return SingleUserProfileResponseSchema(
        data=UserProfileResponseSchema.from_user_profile(user_profile)
    )


@router.get(
    "/user-profiles/{user_profile_id}",
    status_code=status.HTTP_200_OK,
    summary="Retrieve a user profile by ID",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "User profile not found",
            "content": {"application/problem+json": {}},
        },
    },
)
def get_user_profile(
    user_profile_id: int,
    db_session: DBSessionDependency,
) -> SingleUserProfileResponseSchema:
    user_profile = UserProfileService(db_session).get_user_profile(user_profile_id)
    return SingleUserProfileResponseSchema(
        data=UserProfileResponseSchema.from_user_profile(user_profile)
    )

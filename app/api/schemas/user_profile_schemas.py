from datetime import datetime

from fastapi import UploadFile
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
)
from pydantic.alias_generators import to_camel

from app.repositories.models.user_profile import UserProfile


class CreateUserProfileRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    username: str = Field(default="")
    email: str = Field(default="")
    first_name: str = Field(default="")
    last_name: str = Field(default="")
    image_uri: str = Field(default="")
    dni: str = Field(default="")
    location: str = Field(default="")


class UpdateUserProfileRequestSchema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        arbitrary_types_allowed=True,
    )

    username: str = Field(default="")
    email: str = Field(default="")
    first_name: str = Field(default="")
    last_name: str = Field(default="")
    image_uri: str = Field(default="")
    dni: str = Field(default="")
    location: str = Field(default="")
    image: UploadFile | None = Field(default=None)


class UserProfileResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    username: str
    email: str
    first_name: str
    last_name: str
    image_uri: str
    dni: str
    location: str
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_user_profile(cls, user_profile: UserProfile) -> "UserProfileResponseSchema":
        return cls(
            id=user_profile.id,
            username=user_profile.username,
            email=user_profile.email,
            first_name=user_profile.first_name,
            last_name=user_profile.last_name,
            image_uri=user_profile.image_uri,
            dni=user_profile.dni,
            location=user_profile.location,
            created_at=user_profile.created_at,
            updated_at=user_profile.updated_at,
        )


class SingleUserProfileResponseSchema(BaseModel):
    data: UserProfileResponseSchema


class MultipleUserProfilesResponseSchema(BaseModel):
    """Paginated admin list: page metadata plus `data` for the current slice."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    data: list[UserProfileResponseSchema] = Field(
        description=(
            "Profiles for the requested page, ordered by createdAt descending (newest first)."
        ),
    )
    page: int = Field(
        description="Current page index (1-based), echoed from the request query parameter `page`.",
    )
    page_size: int = Field(
        description="Page size, echoed from the request query parameter `pageSize`.",
    )
    count: int = Field(
        description=(
            "Total number of user profiles across all pages. "
            "Total pages can be derived as ceil(count / pageSize) (or 0 when count is 0)."
        ),
    )

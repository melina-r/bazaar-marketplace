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
    description: str = Field(default="")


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
    description: str = Field(default="")
    image: UploadFile | None = Field(default=None)


class PublicUserProfileResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    username: str
    first_name: str
    last_name: str
    image_uri: str
    description: str
    since: datetime

    @classmethod
    def from_user_profile(cls, user_profile: UserProfile) -> "PublicUserProfileResponseSchema":
        return cls(
            id=user_profile.id,
            username=user_profile.username,
            first_name=user_profile.first_name,
            last_name=user_profile.last_name,
            image_uri=user_profile.image_uri,
            description=user_profile.description,
            since=user_profile.created_at,
        )


class FullDataUserProfileResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    user_id: str
    username: str
    email: str
    first_name: str
    last_name: str
    image_uri: str
    dni: str
    location: str
    description: str
    created_at: datetime
    updated_at: datetime
    isBlocked: bool = Field(default=False, alias="isBlocked")

    @classmethod
    def from_user_profile(cls, user_profile: UserProfile) -> "FullDataUserProfileResponseSchema":
        return cls(
            id=user_profile.id,
            user_id=user_profile.user_id,
            username=user_profile.username,
            email=user_profile.email,
            first_name=user_profile.first_name,
            last_name=user_profile.last_name,
            image_uri=user_profile.image_uri,
            dni=user_profile.dni,
            location=user_profile.location,
            description=user_profile.description,
            created_at=user_profile.created_at,
            updated_at=user_profile.updated_at,
            isBlocked=user_profile.status.upper() == "BLOCKED",
        )


class SingleUserProfileResponseSchema(BaseModel):
    data: PublicUserProfileResponseSchema | FullDataUserProfileResponseSchema


class MultipleUserProfilesResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    data: list[PublicUserProfileResponseSchema | FullDataUserProfileResponseSchema]
    page: int
    page_size: int
    count: int

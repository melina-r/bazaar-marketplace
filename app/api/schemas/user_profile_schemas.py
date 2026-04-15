from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
)
from pydantic.alias_generators import to_camel

from app.bdd.models.user_profile import UserProfile


class CreateUserProfileRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    username: str = Field(min_length=1)
    first_name: str = Field(min_length=1)
    last_name: str = Field(min_length=1)
    image_uri: str = Field(min_length=1)
    dni: str = Field(min_length=1)
    location: str = Field(min_length=1)


class UpdateUserProfileRequestSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    username: str | None = Field(default=None, min_length=1)
    first_name: str | None = Field(default=None, min_length=1)
    last_name: str | None = Field(default=None, min_length=1)
    image_uri: str | None = Field(default=None, min_length=1)
    dni: str | None = Field(default=None, min_length=1)
    location: str | None = Field(default=None, min_length=1)


class UserProfileResponseSchema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    username: str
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

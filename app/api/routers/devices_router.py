from fastapi import APIRouter, status

from app.api.dependencies.header import UserProfileIdDependency
from app.api.schemas.register_device_token_request import RegisterDeviceTokenRequest

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.post("", status_code=status.HTTP_201_CREATED)
def register_device_token(
    user_profile_id: UserProfileIdDependency, body: RegisterDeviceTokenRequest
) -> None:
    pass


@router.delete("/{push_token}", status_code=status.HTTP_204_NO_CONTENT)
def unregister_device_token(user_profile_id: UserProfileIdDependency, push_token: str) -> None:
    pass

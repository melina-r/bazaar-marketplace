from fastapi import APIRouter, status

from app.api.dependencies.database import DBSessionDependency
from app.api.dependencies.header import UserProfileIdDependency
from app.api.schemas.register_device_token_request import RegisterDeviceTokenRequest
from app.services.device_token_service import DeviceTokenService

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.post("", status_code=status.HTTP_201_CREATED)
def register_device_token(
    user_profile_id: UserProfileIdDependency,
    body: RegisterDeviceTokenRequest,
    db: DBSessionDependency,
) -> None:
    DeviceTokenService(db).register(int(user_profile_id), body.pushToken)


@router.delete("/{push_token}", status_code=status.HTTP_204_NO_CONTENT)
def unregister_device_token(
    user_profile_id: UserProfileIdDependency,
    push_token: str,
    db: DBSessionDependency,
) -> None:
    DeviceTokenService(db).unregister(int(user_profile_id), push_token)

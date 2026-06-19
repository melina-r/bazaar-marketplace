from fastapi import APIRouter, Response, status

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
) -> Response:
    DeviceTokenService(db).register(int(user_profile_id), body.pushToken)
    return Response(status_code=status.HTTP_201_CREATED)


@router.delete("/{push_token}", status_code=status.HTTP_204_NO_CONTENT)
def unregister_device_token(
    user_profile_id: UserProfileIdDependency,
    push_token: str,
    db: DBSessionDependency,
) -> None:
    DeviceTokenService(db).unregister(int(user_profile_id), push_token)

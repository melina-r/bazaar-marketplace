from pydantic import BaseModel


class RegisterDeviceTokenRequest(BaseModel):
    pushToken: str
    platform: str

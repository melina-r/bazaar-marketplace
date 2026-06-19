from pydantic import BaseModel


class RegisterDeviceTokenRequest(BaseModel):
    pushToken: str

from pydantic import BaseModel
from typing import Literal


class ErrorResponse(BaseModel):
    type: Literal["about:blank"] = "about:blank"
    title: str
    status: int
    detail: str
    instance: str

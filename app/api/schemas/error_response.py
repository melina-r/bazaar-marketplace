from typing import Literal

from pydantic import BaseModel


class ErrorResponse(BaseModel):
    type: Literal["about:blank"] = "about:blank"
    title: str
    status: int
    detail: str
    instance: str

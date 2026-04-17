# app/dependencies/headers.py
from typing import Annotated

from fastapi import Depends, HTTPException, Request, status


class HeaderParameter:
    def __init__(self, header_name: str, required: bool = True):
        self.header_name = header_name
        self.required = required

    def __call__(self, request: Request) -> str | None:
        # IMPORTANTE: Starlette/FastAPI convierte internamente
        # todos los keys de los headers a minúsculas.
        value = request.headers.get(self.header_name.lower())

        if not value and self.required:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Falta el header obligatorio: {self.header_name}",
            )

        return value


UserIdDependency = Annotated[str, Depends(HeaderParameter("X-End-User-ID"))]

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import text

from app.api.dependencies.database import DBSessionDependency

router = APIRouter(tags=["Health"])


@router.get("/livez", status_code=status.HTTP_200_OK)
def liveness_probe() -> dict[str, str]:
    return {"status": "alive"}


@router.get("/readyz", status_code=status.HTTP_200_OK)
def readiness_probe(db: DBSessionDependency) -> dict[str, str]:
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ready"}
    except Exception as exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed",
        ) from exception

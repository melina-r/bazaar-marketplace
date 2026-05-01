from fastapi import APIRouter, HTTPException, status

from app.api.dependencies.database import MongoDatabaseDependency

router = APIRouter(tags=["Health"])


@router.get("/livez", status_code=status.HTTP_200_OK)
def liveness_probe() -> dict[str, str]:
    return {"status": "alive"}


@router.get("/readyz", status_code=status.HTTP_200_OK)
def readiness_probe(database: MongoDatabaseDependency) -> dict[str, str]:
    try:
        database.command("ping")
        return {"status": "ready"}
    except Exception as exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection failed",
        ) from exception

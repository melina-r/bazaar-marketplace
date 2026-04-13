from fastapi import APIRouter

router = APIRouter(prefix="/ping", tags=["ping"])


@router.get("")
def ping() -> dict[str, str]:
    return {"message": "pong"}

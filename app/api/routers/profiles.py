from fastapi import APIRouter

router = APIRouter(prefix="/api/v1/profile", tags=["profile"])


@router.get("/")
def get_profile() -> dict[str, dict[str, str]]:
    return {"profile": {"name": "trinidad", "age": "28"}}

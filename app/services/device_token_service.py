from sqlalchemy.orm import Session

from app.repositories.device_token_repository import DeviceTokenRepository


class DeviceTokenService:
    def __init__(self, db_session: Session) -> None:
        self._repo = DeviceTokenRepository(db_session)

    def register(self, profile_id: int, push_token: str) -> None:
        self._repo.upsert(profile_id, push_token)

    def unregister(self, profile_id: int, push_token: str) -> None:
        self._repo.delete(profile_id, push_token)

    def get_push_tokens(self, profile_id: int) -> list[str]:
        return self._repo.get_push_tokens_by_profile_id(profile_id)

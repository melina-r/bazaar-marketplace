from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.repositories.models.device_token import DeviceToken


class DeviceTokenRepository:
    def __init__(self, db_session: Session) -> None:
        self._db_session = db_session

    def upsert(self, profile_id: int, push_token: str) -> None:
        stmt = (
            insert(DeviceToken)
            .values(profile_id=profile_id, push_token=push_token)
            .on_conflict_do_update(
                index_elements=["push_token"],
                set_={"profile_id": profile_id},
            )
        )
        self._db_session.execute(stmt)
        self._db_session.commit()

    def delete(self, profile_id: int, push_token: str) -> None:
        self._db_session.query(DeviceToken).filter(
            DeviceToken.profile_id == profile_id,
            DeviceToken.push_token == push_token,
        ).delete()
        self._db_session.commit()

    def delete_by_token(self, push_token: str) -> None:
        self._db_session.query(DeviceToken).filter(
            DeviceToken.push_token == push_token,
        ).delete()
        self._db_session.commit()

    def get_push_tokens_by_profile_id(self, profile_id: int) -> list[str]:
        rows = (
            self._db_session.query(DeviceToken.push_token)
            .filter(DeviceToken.profile_id == profile_id)
            .all()
        )
        return [row.push_token for row in rows]

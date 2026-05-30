from dataclasses import dataclass
from datetime import datetime


@dataclass
class HistoryEvent:
    level: str
    from_status: str | None
    to_status: str
    actor_type: str
    actor_id: str | None
    created_at: datetime

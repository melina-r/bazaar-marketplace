from pydantic import BaseModel


class UserMetricsResponseSchema(BaseModel):
    total_users_overall: int
    total_users_by_interval: dict[str, int]

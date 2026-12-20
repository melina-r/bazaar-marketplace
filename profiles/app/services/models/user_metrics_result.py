class UserMetricsResult:
    def __init__(
        self,
        total_users_overall: int,
        total_users_by_interval: dict[str, int],
    ) -> None:
        self._total_users_overall = total_users_overall
        self._total_users_by_interval = total_users_by_interval

    # ====================== ACCESSING ====================== #

    def total_users_overall(self) -> int:
        return self._total_users_overall

    def total_users_by_interval(self) -> dict[str, int]:
        return self._total_users_by_interval

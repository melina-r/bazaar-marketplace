class OrderMetricsResult:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        total_orders_overall: int,
        orders_by_status: dict[str, int],
        orders_by_interval: dict[str, int],
    ) -> None:
        self._total_orders_overall = total_orders_overall
        self._orders_by_status = orders_by_status
        self._orders_by_interval = orders_by_interval

    # ====================== ACCESSING ====================== #

    def total_orders_overall(self) -> int:
        return self._total_orders_overall

    def orders_by_status(self) -> dict[str, int]:
        return self._orders_by_status

    def orders_by_interval(self) -> dict[str, int]:
        return self._orders_by_interval

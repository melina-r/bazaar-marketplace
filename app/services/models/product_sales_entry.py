class ProductSalesEntry:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, product_id: str, title: str, units_sold: int) -> None:
        self._product_id = product_id
        self._title = title
        self._units_sold = units_sold

    # ====================== ACCESSING ====================== #

    def product_id(self) -> str:
        return self._product_id

    def title(self) -> str:
        return self._title

    def units_sold(self) -> int:
        return self._units_sold

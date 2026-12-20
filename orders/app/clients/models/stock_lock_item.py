class StockLockItem:
    def __init__(self, product_id: int, quantity: int) -> None:
        self._product_id = product_id
        self._quantity = quantity

    def product_id(self) -> int:
        return self._product_id

    def quantity(self) -> int:
        return self._quantity

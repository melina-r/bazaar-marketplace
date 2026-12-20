class AddCartItemData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, product_id: str, quantity: int) -> None:
        self._product_id = product_id
        self._quantity = quantity

    # ====================== ACCESSING ====================== #

    def product_id(self) -> str:
        return self._product_id

    def quantity(self) -> int:
        return self._quantity

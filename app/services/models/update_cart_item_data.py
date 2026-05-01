class UpdateCartItemData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, quantity: int) -> None:
        self._quantity = quantity

    # ====================== ACCESSING ====================== #

    def quantity(self) -> int:
        return self._quantity

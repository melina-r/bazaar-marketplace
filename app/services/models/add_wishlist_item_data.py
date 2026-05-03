class AddWishlistItemData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(self, product_id: str) -> None:
        self._product_id = product_id

    # ====================== ACCESSING ====================== #

    def product_id(self) -> str:
        return self._product_id

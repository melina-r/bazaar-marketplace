class CartItem:
    def __init__(
        self,
        product_id: str,
        seller_id: str,
        title: str,
        quantity: int,
        unit_price: float,
    ) -> None:
        self._product_id = product_id
        self._seller_id = seller_id
        self._title = title
        self._quantity = quantity
        self._unit_price = unit_price

    def product_id(self) -> str:
        return self._product_id

    def seller_id(self) -> str:
        return self._seller_id

    def title(self) -> str:
        return self._title

    def quantity(self) -> int:
        return self._quantity

    def unit_price(self) -> float:
        return self._unit_price

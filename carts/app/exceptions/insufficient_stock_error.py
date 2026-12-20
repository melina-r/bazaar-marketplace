class InsufficientStockError(Exception):
    def __init__(self, product_id: str, requested_quantity: int, available_quantity: int):
        self.product_id = product_id
        self.requested_quantity = requested_quantity
        self.available_quantity = available_quantity
        self.detail = (
            f"Insufficient stock for product '{product_id}': "
            f"requested {requested_quantity}, available {available_quantity}"
        )

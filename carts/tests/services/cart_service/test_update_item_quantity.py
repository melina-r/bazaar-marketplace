import pytest

from app.exceptions.insufficient_stock_error import InsufficientStockError
from app.exceptions.not_found_error import NotFoundError
from app.services.models.update_cart_item_data import UpdateCartItemData

from .base import CartServiceTestBase


class TestUpdateItemQuantity(CartServiceTestBase):
    def test_update_item_quantity(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=1))

        items = self._cart_service.update_item_quantity(
            self._user(),
            "product-1",
            UpdateCartItemData(quantity=7),
        )

        assert items[0].quantity == 7

    def test_update_item_quantity_does_not_affect_other_items(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=2))
        self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2", quantity=4),
        )

        items = self._cart_service.update_item_quantity(
            self._user(),
            "product-1",
            UpdateCartItemData(quantity=9),
        )

        quantities = {item.product_id: item.quantity for item in items}
        assert quantities == {"product-1": 9, "product-2": 4}

    def test_update_item_quantity_not_found(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        with pytest.raises(
            NotFoundError,
            match="Item with product_id 'missing' not found in cart",
        ):
            self._cart_service.update_item_quantity(
                self._user(),
                "missing",
                UpdateCartItemData(quantity=3),
            )

    def test_update_item_quantity_other_users_cart_not_found(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        with pytest.raises(NotFoundError):
            self._cart_service.update_item_quantity(
                self._another_user(),
                "product-1",
                UpdateCartItemData(quantity=3),
            )

    def test_update_item_quantity_at_stock_limit_succeeds(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=1))
        self._products_service._stock_by_product["product-1"] = 5

        items = self._cart_service.update_item_quantity(
            self._user(),
            "product-1",
            UpdateCartItemData(quantity=5),
        )

        assert items[0].quantity == 5

    def test_update_item_quantity_exceeding_stock_raises(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=1))
        self._products_service._stock_by_product["product-1"] = 3

        with pytest.raises(InsufficientStockError) as exc_info:
            self._cart_service.update_item_quantity(
                self._user(),
                "product-1",
                UpdateCartItemData(quantity=5),
            )

        assert exc_info.value.product_id == "product-1"
        assert exc_info.value.requested_quantity == 5
        assert exc_info.value.available_quantity == 3

    def test_update_item_quantity_does_not_persist_when_stock_insufficient(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=2))
        self._products_service._stock_by_product["product-1"] = 3

        with pytest.raises(InsufficientStockError):
            self._cart_service.update_item_quantity(
                self._user(),
                "product-1",
                UpdateCartItemData(quantity=10),
            )

        items = self._cart_service.list_items(self._user())
        assert items[0].quantity == 2

    def test_update_item_quantity_when_product_paused_raises_not_found(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        self._products_service._status_by_product["product-1"] = "paused"

        with pytest.raises(NotFoundError, match="Product 'product-1' not found"):
            self._cart_service.update_item_quantity(
                self._user(),
                "product-1",
                UpdateCartItemData(quantity=2),
            )

    def test_update_item_quantity_when_product_removed_from_catalog_raises(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        del self._products_service._stock_by_product["product-1"]

        with pytest.raises(NotFoundError):
            self._cart_service.update_item_quantity(
                self._user(),
                "product-1",
                UpdateCartItemData(quantity=2),
            )

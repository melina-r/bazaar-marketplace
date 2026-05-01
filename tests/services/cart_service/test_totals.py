from app.services.models.update_cart_item_data import UpdateCartItemData

from .base import CartServiceTestBase


class TestTotals(CartServiceTestBase):
    def test_list_items_includes_line_total_per_item(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=3))

        items = self._cart_service.list_items(self._user())

        assert items[0].quantity == 3
        assert items[0].unit_price == 10.0
        assert items[0].line_total == 30.0

    def test_list_items_line_totals_per_item_are_independent(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=2))
        self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2", quantity=4),
        )

        items = self._cart_service.list_items(self._user())

        line_totals = {item.product_id: item.line_total for item in items}
        assert line_totals == {"product-1": 20.0, "product-2": 40.0}

    def test_update_item_quantity_recalculates_line_total(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=2))

        items = self._cart_service.update_item_quantity(
            self._user(),
            "product-1",
            UpdateCartItemData(quantity=7),
        )

        assert items[0].quantity == 7
        assert items[0].line_total == 70.0

    def test_remove_item_leaves_remaining_line_totals_intact(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=2))
        self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2", quantity=4),
        )

        items = self._cart_service.remove_item(self._user(), "product-1")

        assert len(items) == 1
        assert items[0].product_id == "product-2"
        assert items[0].line_total == 40.0

from .base import CartServiceTestBase


class TestListItems(CartServiceTestBase):
    def test_list_items_empty_when_no_items(self) -> None:
        assert self._cart_service.list_items(self._user()) == []

    def test_list_items_returns_existing(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        items = self._cart_service.list_items(self._user())

        assert len(items) == 1
        assert items[0].user_profile_id == self._user_profile_id()
        assert items[0].title == "Title product-1"
        assert items[0].unit_price == 10.0
        assert items[0].image_uris == ["http://img/product-1.jpg"]

    def test_list_items_exposes_paused_product_status(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        self._products_service._status_by_product["product-1"] = "paused"

        items = self._cart_service.list_items(self._user())

        assert len(items) == 1
        assert items[0].product_id == "product-1"
        assert items[0].status == "paused"

    def test_list_items_exposes_zero_stock(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        self._products_service._stock_by_product["product-1"] = 0

        items = self._cart_service.list_items(self._user())

        assert len(items) == 1
        assert items[0].stock == 0

    def test_list_items_exposes_active_product_status(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        items = self._cart_service.list_items(self._user())

        assert items[0].status == "active"
        assert items[0].stock == 100

    def test_list_items_skips_orphan_product(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        del self._products_service._stock_by_product["product-1"]

        items = self._cart_service.list_items(self._user())

        assert items == []

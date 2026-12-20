import pytest

from app.exceptions.insufficient_stock_error import InsufficientStockError
from app.exceptions.not_found_error import NotFoundError

from .base import CartServiceTestBase


class TestAddItem(CartServiceTestBase):
    def test_add_item_creates_line_when_missing(self) -> None:
        items = self._cart_service.add_item(self._user(), self._add_item_data())

        assert len(items) == 1
        assert items[0].id is not None
        assert items[0].user_profile_id == self._user_profile_id()
        assert items[0].product_id == "product-1"
        assert items[0].quantity == 1
        assert items[0].title == "Title product-1"
        assert items[0].unit_price == 10.0
        assert items[0].image_uris == ["http://img/product-1.jpg"]

    def test_add_item_appends_new_product(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        items = self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2"),
        )

        assert len(items) == 2
        product_ids = {item.product_id for item in items}
        assert product_ids == {"product-1", "product-2"}

    def test_add_item_same_product_sums_quantity(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data(quantity=2))
        items = self._cart_service.add_item(self._user(), self._add_item_data(quantity=3))

        assert len(items) == 1
        assert items[0].product_id == "product-1"
        assert items[0].quantity == 5

    def test_add_item_isolates_carts_between_users(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        self._cart_service.add_item(
            self._another_user(),
            self._add_item_data(product_id="product-2"),
        )

        my_items = self._cart_service.list_items(self._user())
        other_items = self._cart_service.list_items(self._another_user())

        assert {item.product_id for item in my_items} == {"product-1"}
        assert {item.product_id for item in other_items} == {"product-2"}

    def test_add_item_at_exact_stock_limit_succeeds(self) -> None:
        service = self._service_with_stock({"product-1": 3})

        items = service.add_item(self._user(), self._add_item_data(quantity=3))

        assert items[0].quantity == 3

    def test_add_item_exceeding_stock_raises(self) -> None:
        service = self._service_with_stock({"product-1": 2})

        with pytest.raises(InsufficientStockError) as exc_info:
            service.add_item(self._user(), self._add_item_data(quantity=5))

        assert exc_info.value.product_id == "product-1"
        assert exc_info.value.requested_quantity == 5
        assert exc_info.value.available_quantity == 2

    def test_add_item_does_not_persist_when_stock_insufficient(self) -> None:
        service = self._service_with_stock({"product-1": 2})

        with pytest.raises(InsufficientStockError):
            service.add_item(self._user(), self._add_item_data(quantity=5))

        assert service.list_items(self._user()) == []

    def test_add_item_repeat_respects_remaining_stock(self) -> None:
        service = self._service_with_stock({"product-1": 5})

        service.add_item(self._user(), self._add_item_data(quantity=3))

        with pytest.raises(InsufficientStockError) as exc_info:
            service.add_item(self._user(), self._add_item_data(quantity=3))

        assert exc_info.value.requested_quantity == 6
        assert exc_info.value.available_quantity == 5

    def test_add_item_when_product_not_found_raises_not_found(self) -> None:
        service = self._service_with_stock({})

        with pytest.raises(NotFoundError, match="Product 'product-1' not found"):
            service.add_item(self._user(), self._add_item_data())

    def test_add_item_paused_raises_not_found(self) -> None:
        service = self._service_with_status(
            stock_by_product={"product-1": 10},
            status_by_product={"product-1": "paused"},
        )

        with pytest.raises(NotFoundError, match="Product 'product-1' not found"):
            service.add_item(self._user(), self._add_item_data())

    def test_add_item_blocked_raises_not_found(self) -> None:
        service = self._service_with_status(
            stock_by_product={"product-1": 10},
            status_by_product={"product-1": "blocked"},
        )

        with pytest.raises(NotFoundError, match="Product 'product-1' not found"):
            service.add_item(self._user(), self._add_item_data())

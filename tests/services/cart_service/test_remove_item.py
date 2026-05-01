import pytest

from app.exceptions.not_found_error import NotFoundError

from .base import CartServiceTestBase


class TestRemoveItem(CartServiceTestBase):
    def test_remove_item(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2"),
        )

        items = self._cart_service.remove_item(self._user(), "product-1")

        assert {item.product_id for item in items} == {"product-2"}

    def test_remove_item_leaves_cart_empty_when_last_item(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        items = self._cart_service.remove_item(self._user(), "product-1")

        assert items == []

    def test_remove_item_not_found(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())

        with pytest.raises(
            NotFoundError,
            match="Item with product_id 'missing' not found in cart",
        ):
            self._cart_service.remove_item(self._user(), "missing")

    def test_remove_item_when_cart_missing(self) -> None:
        with pytest.raises(NotFoundError):
            self._cart_service.remove_item(self._user(), "product-1")

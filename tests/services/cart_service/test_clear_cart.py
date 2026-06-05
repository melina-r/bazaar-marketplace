from .base import CartServiceTestBase


class TestClearCart(CartServiceTestBase):
    def test_clear_cart_empties_items(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2"),
        )

        items = self._cart_service.clear_cart(self._user())

        assert items == []

    def test_clear_cart_when_empty_is_idempotent(self) -> None:
        items = self._cart_service.clear_cart(self._user())

        assert items == []

    def test_clear_cart_by_profile_id(self) -> None:
        self._cart_service.add_item(self._user(), self._add_item_data())
        self._cart_service.add_item(
            self._user(),
            self._add_item_data(product_id="product-2"),
        )

        self._cart_service.clear_cart_by_profile_id(self._user().user_profile_id())

        items = self._cart_service.list_items(self._user())
        assert items == []

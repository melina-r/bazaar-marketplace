from collections.abc import Generator

import pytest
from sqlalchemy.orm import Session

from app.services.device_token_service import DeviceTokenService
from app.services.models.order_notification_tag import ORDER_TEMPLATES, OrderTag
from app.services.order_notification_service import OrderNotificationService


class TestOrderNotificationService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._service = OrderNotificationService(db_session)
        self._token_service = DeviceTokenService(db_session)
        yield

    # ====================== ACCESSING ====================== #

    def _profile_id(self) -> int:
        return 7

    def _order_id(self) -> str:
        return "order-abc-123"

    def _push_token(self) -> str:
        return "ExponentPushToken[aaaa1111]"

    def _another_push_token(self) -> str:
        return "ExponentPushToken[bbbb2222]"

    # ====================== TESTS - BUILD MESSAGES (NO TOKENS) ====================== #

    def test_build_messages_returns_empty_list_when_profile_has_no_tokens(self) -> None:
        messages = self._service.build_messages(
            OrderTag.CONFIRMED, self._order_id(), self._profile_id()
        )

        assert messages == []

    # ====================== TESTS - BUILD MESSAGES (WITH TOKENS) ====================== #

    def test_build_messages_returns_one_message_per_registered_token(self) -> None:
        self._token_service.register(self._profile_id(), self._push_token())
        self._token_service.register(self._profile_id(), self._another_push_token())

        messages = self._service.build_messages(
            OrderTag.CONFIRMED, self._order_id(), self._profile_id()
        )

        assert len(messages) == 2

    def test_build_messages_addresses_each_token(self) -> None:
        self._token_service.register(self._profile_id(), self._push_token())
        self._token_service.register(self._profile_id(), self._another_push_token())

        messages = self._service.build_messages(
            OrderTag.CONFIRMED, self._order_id(), self._profile_id()
        )

        recipients = {m.to for m in messages}
        assert recipients == {self._push_token(), self._another_push_token()}

    @pytest.mark.parametrize("tag", list(OrderTag))
    def test_build_messages_uses_correct_title_for_each_tag(self, tag: OrderTag) -> None:
        self._token_service.register(self._profile_id(), self._push_token())

        messages = self._service.build_messages(tag, self._order_id(), self._profile_id())

        assert messages[0].title == ORDER_TEMPLATES[tag].title

    @pytest.mark.parametrize("tag", list(OrderTag))
    def test_build_messages_formats_body_with_order_id(self, tag: OrderTag) -> None:
        self._token_service.register(self._profile_id(), self._push_token())

        messages = self._service.build_messages(tag, self._order_id(), self._profile_id())

        expected_body = ORDER_TEMPLATES[tag].body_template.format(order_id=self._order_id())
        assert messages[0].body == expected_body

    def test_build_messages_data_contains_tag_value_and_order_id(self) -> None:
        self._token_service.register(self._profile_id(), self._push_token())

        messages = self._service.build_messages(
            OrderTag.SHIPPED, self._order_id(), self._profile_id()
        )

        assert messages[0].data == {"type": "SHIPPED", "orderId": self._order_id()}

    def test_build_messages_uses_default_sound(self) -> None:
        self._token_service.register(self._profile_id(), self._push_token())

        messages = self._service.build_messages(
            OrderTag.CONFIRMED, self._order_id(), self._profile_id()
        )

        assert messages[0].sound == "default"

    def test_build_messages_uses_orders_channel(self) -> None:
        self._token_service.register(self._profile_id(), self._push_token())

        messages = self._service.build_messages(
            OrderTag.CONFIRMED, self._order_id(), self._profile_id()
        )

        assert messages[0].channel_id == "orders"

    def test_build_messages_does_not_include_tokens_from_other_profiles(self) -> None:
        other_profile_id = self._profile_id() + 1
        self._token_service.register(other_profile_id, self._another_push_token())

        messages = self._service.build_messages(
            OrderTag.CONFIRMED, self._order_id(), self._profile_id()
        )

        assert messages == []

from collections.abc import Generator

import pytest
from sqlalchemy.orm import Session

from app.services.device_token_service import DeviceTokenService


class TestDeviceTokenService:
    # ====================== SET UP / TEAR DOWN ====================== #

    @pytest.fixture(autouse=True)
    def setup(self, db_session: Session) -> Generator[None, None, None]:
        self._service = DeviceTokenService(db_session)
        yield

    # ====================== ACCESSING ====================== #

    def _profile_id(self) -> int:
        return 42

    def _another_profile_id(self) -> int:
        return 99

    def _push_token(self) -> str:
        return "ExponentPushToken[aaaa1111]"

    def _another_push_token(self) -> str:
        return "ExponentPushToken[bbbb2222]"

    # ====================== TESTS - REGISTER ====================== #

    def test_register_token_makes_it_retrievable(self) -> None:
        self._service.register(self._profile_id(), self._push_token())

        tokens = self._service.get_push_tokens(self._profile_id())

        assert self._push_token() in tokens

    def test_register_multiple_tokens_for_same_profile(self) -> None:
        self._service.register(self._profile_id(), self._push_token())
        self._service.register(self._profile_id(), self._another_push_token())

        tokens = self._service.get_push_tokens(self._profile_id())

        assert self._push_token() in tokens
        assert self._another_push_token() in tokens

    def test_register_same_token_twice_does_not_duplicate(self) -> None:
        self._service.register(self._profile_id(), self._push_token())
        self._service.register(self._profile_id(), self._push_token())

        tokens = self._service.get_push_tokens(self._profile_id())

        assert tokens.count(self._push_token()) == 1

    def test_register_token_reassigns_it_to_new_profile(self) -> None:
        self._service.register(self._profile_id(), self._push_token())
        self._service.register(self._another_profile_id(), self._push_token())

        original_tokens = self._service.get_push_tokens(self._profile_id())
        new_tokens = self._service.get_push_tokens(self._another_profile_id())

        assert self._push_token() not in original_tokens
        assert self._push_token() in new_tokens

    # ====================== TESTS - UNREGISTER ====================== #

    def test_unregister_removes_token(self) -> None:
        self._service.register(self._profile_id(), self._push_token())
        self._service.unregister(self._profile_id(), self._push_token())

        tokens = self._service.get_push_tokens(self._profile_id())

        assert self._push_token() not in tokens

    def test_unregister_only_removes_target_token(self) -> None:
        self._service.register(self._profile_id(), self._push_token())
        self._service.register(self._profile_id(), self._another_push_token())
        self._service.unregister(self._profile_id(), self._push_token())

        tokens = self._service.get_push_tokens(self._profile_id())

        assert self._push_token() not in tokens
        assert self._another_push_token() in tokens

    def test_unregister_nonexistent_token_does_not_raise(self) -> None:
        self._service.unregister(self._profile_id(), self._push_token())

    # ====================== TESTS - GET PUSH TOKENS ====================== #

    def test_get_push_tokens_returns_empty_when_none_registered(self) -> None:
        tokens = self._service.get_push_tokens(self._profile_id())

        assert tokens == []

    def test_get_push_tokens_only_returns_tokens_for_given_profile(self) -> None:
        self._service.register(self._profile_id(), self._push_token())
        self._service.register(self._another_profile_id(), self._another_push_token())

        tokens = self._service.get_push_tokens(self._profile_id())

        assert self._push_token() in tokens
        assert self._another_push_token() not in tokens

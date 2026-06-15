from unittest.mock import MagicMock, call, patch

from exponent_server_sdk import DeviceNotRegisteredError, PushTicketError

from app.services.expo_push_service import send_expo_notifications


class TestSendExpoNotifications:
    # ====================== ACCESSING ====================== #

    def _mock_db(self) -> MagicMock:
        return MagicMock()

    def _make_response(self, token: str, side_effect: Exception | None = None) -> MagicMock:
        response = MagicMock()
        response.push_message.to = token
        response.status = "ok"
        if side_effect:
            response.validate_response.side_effect = side_effect
        return response

    # ====================== TESTS - NO MESSAGES ====================== #

    def test_does_nothing_when_messages_list_is_empty(self) -> None:
        with patch("app.services.expo_push_service.PushClient") as MockPushClient:
            send_expo_notifications([], self._mock_db())

            MockPushClient.assert_not_called()

    # ====================== TESTS - SENDING ====================== #

    def test_publishes_all_messages_via_client(self) -> None:
        messages = [MagicMock(), MagicMock()]
        response = self._make_response("token-aaa")

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository"),
        ):
            MockPushClient.return_value.publish_multiple.return_value = [response]

            send_expo_notifications(messages, self._mock_db())

            MockPushClient.return_value.publish_multiple.assert_called_once_with(messages)

    def test_validates_each_ticket_response(self) -> None:
        messages = [MagicMock(), MagicMock()]
        responses = [self._make_response("token-aaa"), self._make_response("token-bbb")]

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository"),
        ):
            MockPushClient.return_value.publish_multiple.return_value = responses

            send_expo_notifications(messages, self._mock_db())

            for r in responses:
                r.validate_response.assert_called_once()

    # ====================== TESTS - STALE TOKEN CLEANUP ====================== #

    def test_deletes_stale_token_on_device_not_registered_error(self) -> None:
        token = "stale-token"
        message = MagicMock()
        response = self._make_response(token, side_effect=DeviceNotRegisteredError(MagicMock()))

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository") as MockRepo,
        ):
            MockPushClient.return_value.publish_multiple.return_value = [response]

            send_expo_notifications([message], self._mock_db())

            MockRepo.return_value.delete_by_token.assert_called_once_with(token)

    def test_only_deletes_the_stale_token_not_others(self) -> None:
        messages = [MagicMock(), MagicMock()]
        responses = [
            self._make_response("stale-token", side_effect=DeviceNotRegisteredError(MagicMock())),
            self._make_response("valid-token"),
        ]

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository") as MockRepo,
        ):
            MockPushClient.return_value.publish_multiple.return_value = responses

            send_expo_notifications(messages, self._mock_db())

            MockRepo.return_value.delete_by_token.assert_called_once_with("stale-token")

    def test_deletes_all_stale_tokens_when_multiple_fail(self) -> None:
        messages = [MagicMock(), MagicMock()]
        responses = [
            self._make_response("stale-1", side_effect=DeviceNotRegisteredError(MagicMock())),
            self._make_response("stale-2", side_effect=DeviceNotRegisteredError(MagicMock())),
        ]

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository") as MockRepo,
        ):
            MockPushClient.return_value.publish_multiple.return_value = responses

            send_expo_notifications(messages, self._mock_db())

            MockRepo.return_value.delete_by_token.assert_has_calls(
                [call("stale-1"), call("stale-2")]
            )

    # ====================== TESTS - ERROR HANDLING ====================== #

    def test_handles_push_ticket_error_without_raising(self) -> None:
        response = self._make_response("token-aaa", side_effect=PushTicketError(MagicMock()))

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository"),
        ):
            MockPushClient.return_value.publish_multiple.return_value = [response]

            send_expo_notifications([MagicMock()], self._mock_db())

    def test_push_ticket_error_does_not_delete_token(self) -> None:
        response = self._make_response("token-aaa", side_effect=PushTicketError(MagicMock()))

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository") as MockRepo,
        ):
            MockPushClient.return_value.publish_multiple.return_value = [response]

            send_expo_notifications([MagicMock()], self._mock_db())

            MockRepo.return_value.delete_by_token.assert_not_called()

    def test_handles_network_error_from_expo_without_raising(self) -> None:
        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository"),
        ):
            MockPushClient.return_value.publish_multiple.side_effect = ConnectionError(
                "Expo unreachable"
            )

            send_expo_notifications([MagicMock()], self._mock_db())

    def test_network_error_does_not_delete_any_token(self) -> None:
        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository") as MockRepo,
        ):
            MockPushClient.return_value.publish_multiple.side_effect = ConnectionError(
                "Expo unreachable"
            )

            send_expo_notifications([MagicMock()], self._mock_db())

            MockRepo.return_value.delete_by_token.assert_not_called()

    def test_continues_processing_remaining_tokens_after_stale_token(self) -> None:
        passing_response = self._make_response("valid-token")
        responses = [
            self._make_response("stale-token", side_effect=DeviceNotRegisteredError(MagicMock())),
            passing_response,
        ]

        with (
            patch("app.services.expo_push_service.PushClient") as MockPushClient,
            patch("app.services.expo_push_service.DeviceTokenRepository"),
        ):
            MockPushClient.return_value.publish_multiple.return_value = responses

            send_expo_notifications([MagicMock(), MagicMock()], self._mock_db())

            passing_response.validate_response.assert_called_once()

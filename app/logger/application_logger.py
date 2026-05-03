import logging
import sys
from typing import Any

from app.logger.json_formatter import JSONFormatter


class ApplicationLogger:
    def _initialize_logger(self, logger_name: str) -> logging.Logger:
        self._logger = logging.getLogger(logger_name)
        if not self._logger.handlers:
            stream_handler = logging.StreamHandler(stream=sys.stdout)
            stream_handler.setFormatter(JSONFormatter(datefmt="%Y-%m-%dT%H:%M:%S"))
            self._logger.setLevel(logging.DEBUG)
            self._logger.addHandler(stream_handler)
        return self._logger

    def __init__(self, name: str):
        self._initialize_logger(name)

    def emit_critical(self, message: str, structured_data: dict[str, Any] | None = None) -> None:
        self._logger.critical(
            message,
            extra={"extra_information": structured_data or {}},
        )

    def emit_error(self, message: str, structured_data: dict[str, Any] | None = None) -> None:
        self._logger.error(
            message,
            extra={"extra_information": structured_data or {}},
        )

    def emit_warning(self, message: str, structured_data: dict[str, Any] | None = None) -> None:
        self._logger.warning(
            message,
            extra={
                "extra_information": structured_data or {},
            },
        )

    def emit_info(self, message: str, structured_data: dict[str, Any] | None = None) -> None:
        self._logger.info(
            message,
            extra={"extra_information": structured_data or {}},
        )

    def emit_debug(self, message: str, structured_data: dict[str, Any] | None = None) -> None:
        self._logger.debug(
            message,
            extra={"extra_information": structured_data or {}},
        )


main_logger_name = "CommerceApplication"
application_logger = ApplicationLogger(main_logger_name)

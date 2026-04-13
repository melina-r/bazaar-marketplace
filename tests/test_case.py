from typing import Any

import pytest


class TestCase:

    # ====================== SET UP / TEAR DOWN ====================== #

    def _set_up(self) -> None:
        # do nothing by default
        pass

    def _tear_down(self) -> None:
        # do nothing by default
        pass

    @pytest.fixture(autouse=True)
    def configure_base_test_flow(self) -> Any:
        self._set_up()
        yield
        self._tear_down()

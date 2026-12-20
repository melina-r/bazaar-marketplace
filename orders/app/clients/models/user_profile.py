class UserProfile:
    def __init__(self, first_name: str, last_name: str) -> None:
        self._first_name = first_name
        self._last_name = last_name

    def first_name(self) -> str:
        return self._first_name

    def last_name(self) -> str:
        return self._last_name

    def full_name(self) -> str:
        return f"{self._first_name} {self._last_name}"

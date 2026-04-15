class UpdateUserProfileData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        username: str | None,
        first_name: str | None,
        last_name: str | None,
        image_uri: str | None,
        dni: str | None,
        location: str | None,
    ) -> None:
        self._username = username
        self._first_name = first_name
        self._last_name = last_name
        self._image_uri = image_uri
        self._dni = dni
        self._location = location

    # ====================== ACCESSING ====================== #

    def username(self) -> str | None:
        return self._username

    def first_name(self) -> str | None:
        return self._first_name

    def last_name(self) -> str | None:
        return self._last_name

    def image_uri(self) -> str | None:
        return self._image_uri

    def dni(self) -> str | None:
        return self._dni

    def location(self) -> str | None:
        return self._location

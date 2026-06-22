class UpdateUserProfileData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        username: str,
        email: str,
        first_name: str,
        last_name: str,
        image_uri: str,
        dni: str,
        location: str,
        description: str,
    ) -> None:
        self._username = username
        self._email = email
        self._first_name = first_name
        self._last_name = last_name
        self._image_uri = image_uri
        self._dni = dni
        self._location = location
        self._description = description

    # ====================== ACCESSING ====================== #

    def username(self) -> str:
        return self._username

    def email(self) -> str:
        return self._email

    def first_name(self) -> str:
        return self._first_name

    def last_name(self) -> str:
        return self._last_name

    def image_uri(self) -> str:
        return self._image_uri

    def dni(self) -> str:
        return self._dni

    def location(self) -> str:
        return self._location

    def description(self) -> str:
        return self._description

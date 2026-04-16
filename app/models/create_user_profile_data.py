class CreateUserProfileData:
    # ====================== PRIVATE - INITIALIZE ====================== #

    def __init__(
        self,
        auth_user_id: str,
        username: str,
        first_name: str,
        last_name: str,
        image_uri: str,
        dni: str,
        location: str,
    ) -> None:
        self._auth_user_id = auth_user_id
        self._username = username
        self._first_name = first_name
        self._last_name = last_name
        self._image_uri = image_uri
        self._dni = dni
        self._location = location

    # ====================== ACCESSING ====================== #

    def auth_user_id(self) -> str:
        return self._auth_user_id

    def username(self) -> str:
        return self._username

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

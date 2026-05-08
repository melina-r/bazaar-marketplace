class PermissionsError(Exception):
    def __init__(self, detail: str):
        self.detail = detail

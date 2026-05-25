from fastapi import UploadFile

from app.exceptions.invalid_input_error import InvalidInputError
from app.storage.image_storage import ALLOWED_CONTENT_TYPES


class DevStubImageStorage:
    """Almacenamiento en memoria cuando no hay bucket S3 (p. ej. integración local)."""

    def upload_image(self, file: UploadFile, profile_id: str) -> str:
        if file.content_type not in ALLOWED_CONTENT_TYPES:
            allowed = ", ".join(sorted(ALLOWED_CONTENT_TYPES))
            raise InvalidInputError(
                f"Unsupported image type '{file.content_type}'. Allowed: {allowed}"
            )
        return f"https://fake-bucket.s3.amazonaws.com/profiles/profile_{profile_id}"

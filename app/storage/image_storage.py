from typing import Any, BinaryIO

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import UploadFile

from app.exceptions.invalid_input_error import InvalidInputError
from app.exceptions.storage_error import StorageError

ALLOWED_CONTENT_TYPES = frozenset({"image/jpeg", "image/png", "image/webp"})
MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024


class ImageStorage:
    def __init__(
        self,
        bucket: str,
        region: str,
        access_key_id: str | None = None,
        secret_access_key: str | None = None,
        s3_client: object | None = None,
    ) -> None:
        if not bucket:
            raise RuntimeError("AWS_S3_BUCKET is not configured")
        if not region:
            raise RuntimeError("AWS_REGION is not configured")

        self._bucket = bucket
        self._region = region
        self._s3_client: Any = s3_client or boto3.client(
            "s3",
            region_name=region,
            aws_access_key_id=access_key_id or None,
            aws_secret_access_key=secret_access_key or None,
        )

    def upload_image(self, file: UploadFile, profile_id: str) -> str:
        content_type = self._assert_valid_content_type(file)
        self._assert_within_size_limit(file)

        key = self._build_key(profile_id)
        try:
            self._s3_client.upload_fileobj(
                file.file,
                self._bucket,
                key,
                ExtraArgs={"ContentType": content_type},
            )
        except (BotoCoreError, ClientError) as exc:
            raise StorageError(f"Failed to upload image to storage: {exc}") from exc

        return f"https://{self._bucket}.s3.{self._region}.amazonaws.com/{key}"

    def _assert_valid_content_type(self, file: UploadFile) -> str:
        content_type = file.content_type
        if content_type is None or content_type not in ALLOWED_CONTENT_TYPES:
            allowed = ", ".join(sorted(ALLOWED_CONTENT_TYPES))
            raise InvalidInputError(f"Unsupported image type '{content_type}'. Allowed: {allowed}")
        return content_type

    def _assert_within_size_limit(self, file: UploadFile) -> None:
        if self._size_of(file.file) > MAX_IMAGE_SIZE_BYTES:
            raise InvalidInputError(f"Image '{file.filename}' exceeds the 5MB size limit")

    def _size_of(self, file_obj: BinaryIO) -> int:
        file_obj.seek(0, 2)
        size = file_obj.tell()
        file_obj.seek(0)
        return size

    def _build_key(self, profile_id: str) -> str:
        return f"profiles/profile_{profile_id}"

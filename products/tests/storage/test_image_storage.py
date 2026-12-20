from io import BytesIO
from typing import Any, BinaryIO

import pytest
from botocore.exceptions import ClientError
from fastapi import UploadFile
from starlette.datastructures import Headers

from app.exceptions.invalid_input_error import InvalidInputError
from app.exceptions.storage_error import StorageError
from app.storage.image_storage import MAX_IMAGE_SIZE_BYTES, ImageStorage


class _StubS3Client:
    def __init__(self, raise_on_upload: Exception | None = None) -> None:
        self._raise_on_upload = raise_on_upload
        self.upload_calls: list[tuple] = []

    def upload_fileobj(
        self,
        fileobj: BinaryIO,
        bucket: str,
        key: str,
        ExtraArgs: dict[str, Any] | None = None,  # noqa: N803
    ) -> None:
        if self._raise_on_upload is not None:
            raise self._raise_on_upload
        self.upload_calls.append((bucket, key, ExtraArgs))


class TestImageStorage:
    def _storage(self, s3_client: _StubS3Client) -> ImageStorage:
        return ImageStorage(
            bucket="test-bucket",
            region="us-east-1",
            s3_client=s3_client,
        )

    def _upload(self, content_type: str, payload: bytes = b"x") -> UploadFile:
        return UploadFile(
            filename="test.jpg",
            file=BytesIO(payload),
            headers=Headers({"content-type": content_type}),
        )

    def test_upload_returns_public_url(self) -> None:
        s3 = _StubS3Client()
        storage = self._storage(s3)

        uris = storage.upload_images([self._upload("image/jpeg")], profile_id="profile-1")

        assert len(uris) == 1
        assert uris[0].startswith(
            "https://test-bucket.s3.us-east-1.amazonaws.com/products/profile-1/"
        )
        assert uris[0].endswith(".jpg")
        assert len(s3.upload_calls) == 1

    def test_upload_with_unsupported_content_type_raises_invalid_input(self) -> None:
        storage = self._storage(_StubS3Client())

        with pytest.raises(InvalidInputError, match="Unsupported image type"):
            storage.upload_images([self._upload("image/gif")], profile_id="profile-1")

    def test_upload_with_oversize_file_raises_invalid_input(self) -> None:
        storage = self._storage(_StubS3Client())
        oversized = self._upload("image/jpeg", payload=b"x" * (MAX_IMAGE_SIZE_BYTES + 1))

        with pytest.raises(InvalidInputError, match="exceeds the 5MB size limit"):
            storage.upload_images([oversized], profile_id="profile-1")

    def test_upload_with_failing_s3_raises_storage_error(self) -> None:
        s3 = _StubS3Client(
            raise_on_upload=ClientError(
                {"Error": {"Code": "AccessDenied", "Message": "denied"}},
                "PutObject",
            )
        )
        storage = self._storage(s3)

        with pytest.raises(StorageError, match="Failed to upload image to storage"):
            storage.upload_images([self._upload("image/jpeg")], profile_id="profile-1")

    def test_constructor_without_bucket_raises(self) -> None:
        with pytest.raises(RuntimeError, match="AWS_S3_BUCKET is not configured"):
            ImageStorage(bucket="", region="us-east-1", s3_client=_StubS3Client())

    def test_constructor_without_region_raises(self) -> None:
        with pytest.raises(RuntimeError, match="AWS_REGION is not configured"):
            ImageStorage(bucket="b", region="", s3_client=_StubS3Client())

from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from app.api.config.environment_configuration import environment_configuration
from app.storage.dev_stub_image_storage import DevStubImageStorage
from app.storage.image_storage import ImageStorage


@lru_cache(maxsize=1)
def get_image_storage() -> ImageStorage | DevStubImageStorage:
    bucket = environment_configuration.aws_s3_bucket
    region = environment_configuration.aws_region
    if not bucket or not region:
        return DevStubImageStorage()
    return ImageStorage(
        bucket=bucket,
        region=region,
        access_key_id=environment_configuration.aws_access_key_id,
        secret_access_key=environment_configuration.aws_secret_access_key,
    )


ImageStorageDependency = Annotated[
    ImageStorage | DevStubImageStorage,
    Depends(get_image_storage),
]

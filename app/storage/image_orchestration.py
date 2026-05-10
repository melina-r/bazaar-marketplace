from typing import Protocol

from fastapi import UploadFile

from app.exceptions.invalid_input_error import InvalidInputError


class ImageUploadBackend(Protocol):
    def upload_images(self, files: list[UploadFile], profile_id: str) -> list[str]: ...


MIN_PRODUCT_IMAGES = 1
MAX_PRODUCT_IMAGES = 5
NEW_IMAGE_PREFIX = "__new__:"


def assert_image_count(count: int) -> None:
    if count < MIN_PRODUCT_IMAGES:
        raise InvalidInputError(f"At least {MIN_PRODUCT_IMAGES} image is required")
    if count > MAX_PRODUCT_IMAGES:
        raise InvalidInputError(f"At most {MAX_PRODUCT_IMAGES} images are allowed")


def upload_images_for_create(
    image_storage: ImageUploadBackend,
    images: list[UploadFile],
    profile_id: str,
) -> list[str]:
    assert_image_count(len(images))
    return image_storage.upload_images(images, profile_id=profile_id)


def upload_images_for_update(
    image_storage: ImageUploadBackend,
    images: list[UploadFile],
    existing_image_uris: list[str],
    image_order: list[str],
    profile_id: str,
) -> list[str]:
    _validate_image_order(image_order, existing_image_uris, len(images))
    final_count = len(image_order) if image_order else len(existing_image_uris) + len(images)
    assert_image_count(final_count)

    new_image_uris = image_storage.upload_images(images, profile_id=profile_id)
    return _resolve_image_order(image_order, existing_image_uris, new_image_uris)


def _validate_image_order(
    tokens: list[str],
    existing_uris: list[str],
    new_image_count: int,
) -> None:
    if not tokens:
        return
    existing_set = set(existing_uris)
    for token in tokens:
        if token.startswith(NEW_IMAGE_PREFIX):
            try:
                idx = int(token[len(NEW_IMAGE_PREFIX) :])
            except ValueError as exc:
                raise InvalidInputError(f"Invalid imageOrder token '{token}'") from exc
            if idx < 0 or idx >= new_image_count:
                raise InvalidInputError(f"imageOrder references missing new image at index {idx}")
        elif token not in existing_set:
            raise InvalidInputError(f"imageOrder references unknown existing image '{token}'")


def _resolve_image_order(
    tokens: list[str],
    existing_uris: list[str],
    new_uris: list[str],
) -> list[str]:
    if not tokens:
        return list(existing_uris) + list(new_uris)
    resolved: list[str] = []
    for token in tokens:
        if token.startswith(NEW_IMAGE_PREFIX):
            idx = int(token[len(NEW_IMAGE_PREFIX) :])
            resolved.append(new_uris[idx])
        else:
            resolved.append(token)
    return resolved

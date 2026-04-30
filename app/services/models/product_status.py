from enum import StrEnum


class ProductStatus(StrEnum):
    ACTIVE = "active"
    PAUSED = "paused"
    BLOCKED = "blocked"  # exclusive admin
    DELETED = "deleted"  # soft delete

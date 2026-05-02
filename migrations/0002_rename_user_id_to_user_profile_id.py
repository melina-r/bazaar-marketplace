"""Rename cart_items.user_id to user_profile_id (field, validator, unique index)."""

from pymongo.collection import Collection
from pymongo.database import Database

name = "0002_rename_user_id_to_user_profile_id"
dependencies: list[str] = ["0001_create_cart_items_index"]

COLLECTION_NAME = "cart_items"
OLD_INDEX_NAME = "user_id_product_id_unique"
NEW_INDEX_NAME = "user_profile_id_product_id_unique"

OLD_VALIDATOR = {
    "$jsonSchema": {
        "bsonType": "object",
        "required": ["user_id", "product_id", "quantity", "created_at", "updated_at"],
        "properties": {
            "user_id": {"bsonType": "string"},
            "product_id": {"bsonType": "string"},
            "quantity": {"bsonType": ["int", "long"], "minimum": 1},
            "created_at": {"bsonType": "date"},
            "updated_at": {"bsonType": "date"},
        },
    }
}

NEW_VALIDATOR = {
    "$jsonSchema": {
        "bsonType": "object",
        "required": ["user_profile_id", "product_id", "quantity", "created_at", "updated_at"],
        "properties": {
            "user_profile_id": {"bsonType": "string"},
            "product_id": {"bsonType": "string"},
            "quantity": {"bsonType": ["int", "long"], "minimum": 1},
            "created_at": {"bsonType": "date"},
            "updated_at": {"bsonType": "date"},
        },
    }
}


def _index_names(collection: Collection) -> set[str]:
    return {index["name"] for index in collection.list_indexes()}


def upgrade(db: Database) -> None:
    collection = db[COLLECTION_NAME]

    if OLD_INDEX_NAME in _index_names(collection):
        collection.drop_index(OLD_INDEX_NAME)

    collection.update_many(
        {"user_id": {"$exists": True}},
        {"$rename": {"user_id": "user_profile_id"}},
        bypass_document_validation=True,
    )

    db.command("collMod", COLLECTION_NAME, validator=NEW_VALIDATOR)

    collection.create_index(
        [("user_profile_id", 1), ("product_id", 1)],
        unique=True,
        name=NEW_INDEX_NAME,
    )


def downgrade(db: Database) -> None:
    collection = db[COLLECTION_NAME]

    if NEW_INDEX_NAME in _index_names(collection):
        collection.drop_index(NEW_INDEX_NAME)

    collection.update_many(
        {"user_profile_id": {"$exists": True}},
        {"$rename": {"user_profile_id": "user_id"}},
        bypass_document_validation=True,
    )

    db.command("collMod", COLLECTION_NAME, validator=OLD_VALIDATOR)

    collection.create_index(
        [("user_id", 1), ("product_id", 1)],
        unique=True,
        name=OLD_INDEX_NAME,
    )

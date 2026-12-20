"""Create cart_items collection with schema validator and unique index."""

from pymongo.database import Database

name = "0001_create_cart_items_index"
dependencies: list[str] = []

COLLECTION_NAME = "cart_items"
INDEX_NAME = "user_id_product_id_unique"

VALIDATOR = {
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


def upgrade(db: Database) -> None:
    if COLLECTION_NAME not in db.list_collection_names():
        db.create_collection(COLLECTION_NAME, validator=VALIDATOR)
    else:
        db.command("collMod", COLLECTION_NAME, validator=VALIDATOR)

    db.cart_items.create_index(
        [("user_id", 1), ("product_id", 1)],
        unique=True,
        name=INDEX_NAME,
    )


def downgrade(db: Database) -> None:
    db.cart_items.drop_index(INDEX_NAME)
    db.drop_collection(COLLECTION_NAME)

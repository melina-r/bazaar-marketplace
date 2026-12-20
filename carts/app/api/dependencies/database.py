from typing import Annotated

from fastapi import Depends
from pymongo import MongoClient
from pymongo.database import Database

from app.api.config.environment_configuration import environment_configuration

mongo_client: MongoClient = MongoClient(environment_configuration.mongo_uri)


def get_mongo_database() -> Database:
    return mongo_client[environment_configuration.mongo_db]


MongoDatabaseDependency = Annotated[Database, Depends(get_mongo_database)]

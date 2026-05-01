from collections.abc import Generator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pymongo import MongoClient
from pymongo.database import Database
from pymongo_migrate.mongo_migrate import MongoMigrate

import app.api.dependencies.database as database_module
from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import get_mongo_database
from app.main import create_app

mongo_uri = environment_configuration.mongo_uri
mongo_db_test = environment_configuration.mongo_db_test

_mongo_test_client: MongoClient = MongoClient(mongo_uri)

APPLICATION_URL = "http://application:8080"


@pytest.fixture(autouse=True)
def mongo_database() -> Generator[Database, None, None]:
    _mongo_test_client.drop_database(mongo_db_test)
    database = _mongo_test_client[mongo_db_test]
    MongoMigrate(
        client=_mongo_test_client,
        database=mongo_db_test,
        migrations_dir="migrations",
    ).upgrade()
    yield database


@pytest.fixture(autouse=True)
def _fresh_production_mongo_client() -> Generator[None, None, None]:
    # The app's lifespan closes the module-level mongo_client on shutdown.
    # Rebind a fresh client before each test so the next lifespan startup works.
    database_module.mongo_client = MongoClient(mongo_uri)
    yield


@pytest.fixture(autouse=True)
def app(mongo_database: Database) -> Generator[FastAPI, None, None]:
    def override_get_mongo_database() -> Database:
        return mongo_database

    app = create_app()
    app.dependency_overrides[get_mongo_database] = override_get_mongo_database

    yield app

    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def api_client(app: FastAPI) -> Generator[TestClient, None, None]:
    with TestClient(
        app,
        base_url=APPLICATION_URL,
        follow_redirects=True,
        raise_server_exceptions=False,
    ) as api_client:
        yield api_client

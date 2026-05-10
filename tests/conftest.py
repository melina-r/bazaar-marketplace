from collections.abc import Generator

import pytest
from fastapi import FastAPI, UploadFile
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import get_db_session
from app.api.dependencies.image_storage import get_image_storage
from app.exceptions.invalid_input_error import InvalidInputError
from app.main import create_app
from app.repositories.models import Base
from app.storage.image_storage import ALLOWED_CONTENT_TYPES


class FakeImageStorage:
    def upload_images(self, files: list[UploadFile], profile_id: str) -> list[str]:
        for file in files:
            if file.content_type not in ALLOWED_CONTENT_TYPES:
                allowed = ", ".join(sorted(ALLOWED_CONTENT_TYPES))
                raise InvalidInputError(
                    f"Unsupported image type '{file.content_type}'. Allowed: {allowed}"
                )
        return [f"https://fake-bucket.s3.amazonaws.com/products/{file.filename}" for file in files]


pg_user = environment_configuration.pg_user
pg_password = environment_configuration.pg_password
pg_host = environment_configuration.pg_host
pg_port = environment_configuration.pg_port
pg_db = environment_configuration.pg_db
pg_db_test = environment_configuration.pg_db_test


DATABASE_URL_MAIN = f"postgresql://{pg_user}:{pg_password}@{pg_host}:{pg_port}/{pg_db}"
DATABASE_URL_TEST = f"postgresql://{pg_user}:{pg_password}@{pg_host}:{pg_port}/{environment_configuration.pg_db_test}"

engine_main = create_engine(DATABASE_URL_MAIN, isolation_level="AUTOCOMMIT")
with engine_main.connect() as conn:
    result = conn.execute(text(f"SELECT 1 FROM pg_database WHERE datname = '{pg_db_test}'"))
    if not result.fetchone():
        conn.execute(text(f"CREATE DATABASE {pg_db_test}"))
engine_main.dispose()

engine_test = create_engine(DATABASE_URL_TEST)
TestSessionLocal = sessionmaker(bind=engine_test)

APPLICATION_URL = "http://application:8080"


@pytest.fixture(autouse=True)
def db_session() -> Generator[Session, None, None]:
    Base.metadata.drop_all(engine_test)
    Base.metadata.create_all(engine_test)

    with TestSessionLocal() as session:
        yield session


@pytest.fixture(autouse=True)
def app(db_session: Session) -> Generator[FastAPI, None, None]:
    def override_get_db_session() -> Generator:
        yield db_session

    app = create_app()
    app.dependency_overrides[get_db_session] = override_get_db_session
    app.dependency_overrides[get_image_storage] = lambda: FakeImageStorage()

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

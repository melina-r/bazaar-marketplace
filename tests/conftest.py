import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.bdd.repositories.models.base_model import Base
from app.dependencies.database import get_db_session
from app.main import app

DATABASE_URL_MAIN = (
    f"postgresql://{os.environ['DATABASE_USER']}:{os.environ['DATABASE_PASSWORD']}"
    f"@{os.environ['DATABASE_HOST']}:{os.environ['DATABASE_PORT']}"
    f"/{os.environ['DATABASE_NAME']}"
)

DATABASE_URL_TEST = (
    f"postgresql://{os.environ['DATABASE_USER']}:{os.environ['DATABASE_PASSWORD']}"
    f"@{os.environ['DATABASE_HOST']}:{os.environ['DATABASE_PORT']}"
    f"/{os.environ['DATABASE_NAME_TEST']}"
)

engine_main = create_engine(DATABASE_URL_MAIN, isolation_level="AUTOCOMMIT")
with engine_main.connect() as conn:
    result = conn.execute(
        text(f"SELECT 1 FROM pg_database WHERE datname = '{os.environ['DATABASE_NAME_TEST']}'")
    )
    if not result.fetchone():
        conn.execute(text(f"CREATE DATABASE {os.environ['DATABASE_NAME_TEST']}"))
engine_main.dispose()

engine_test = create_engine(DATABASE_URL_TEST)
TestSessionLocal = sessionmaker(bind=engine_test)


@pytest.fixture(autouse=True)
def db_session() -> Generator[Session, None, None]:
    Base.metadata.drop_all(engine_test)
    Base.metadata.create_all(engine_test)

    session = TestSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(autouse=True)
def api_client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db_session() -> Generator:
        yield db_session

    app.dependency_overrides[get_db_session] = override_get_db_session

    yield TestClient(app)

    app.dependency_overrides.clear()

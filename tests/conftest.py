import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.bdd.models import Base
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


@pytest.fixture(autouse=False)
def api_client() -> Generator[TestClient, None, None]:
    Base.metadata.drop_all(engine_test)
    Base.metadata.create_all(engine_test)

    session = TestSessionLocal()

    def override_get_db_session() -> Generator:
        try:
            yield session
        finally:
            pass

    app.dependency_overrides[get_db_session] = override_get_db_session

    yield TestClient(app)

    session.close()
    app.dependency_overrides.clear()

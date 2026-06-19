from collections.abc import Callable, Generator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pytest_httpx import HTTPXMock
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.api.config.environment_configuration import environment_configuration
from app.api.dependencies.database import get_db_session
from app.main import create_app
from app.repositories.models import Base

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
with engine_test.connect() as conn:
    conn.execute(text("CREATE EXTENSION IF NOT EXISTS unaccent"))
    conn.commit()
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


def _products_action_url(action: str, user_profile_id: int) -> str:
    return (
        f"{environment_configuration.products_service_url}"
        f"/internal/user-profiles/{user_profile_id}/{action}"
    )


@pytest.fixture
def mock_products_block(httpx_mock: HTTPXMock) -> Callable[..., str]:
    def _mock(user_profile_id: int, status_code: int = 204) -> str:
        url = _products_action_url("block", user_profile_id)
        httpx_mock.add_response(url=url, method="POST", status_code=status_code)
        return url

    return _mock


@pytest.fixture
def mock_products_activate(httpx_mock: HTTPXMock) -> Callable[..., str]:
    def _mock(user_profile_id: int, status_code: int = 204) -> str:
        url = _products_action_url("activate", user_profile_id)
        httpx_mock.add_response(url=url, method="POST", status_code=status_code)
        return url

    return _mock

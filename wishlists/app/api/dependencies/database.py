from collections.abc import Generator
from typing import Annotated
from urllib.parse import quote_plus

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.orm.session import sessionmaker as SessionMaker

from app.api.config.environment_configuration import environment_configuration


def database_url() -> str:
    pg_user = environment_configuration.postgres_user
    pg_password = environment_configuration.postgres_password
    pg_host = environment_configuration.postgres_host
    pg_port = environment_configuration.postgres_port
    pg_db = environment_configuration.postgres_db

    if not pg_user or not pg_password or not pg_host or not pg_db:
        raise RuntimeError(
            "Database configuration missing. Set PG_USER, PG_PASSWORD, PG_HOST, PG_PORT, PG_DB."
        )

    pg_user_q = quote_plus(pg_user)
    pg_password_q = quote_plus(pg_password)

    # Cloud Run + Cloud SQL: connect via Unix domain socket mounted at /cloudsql/<connectionName>
    if pg_host.startswith("/cloudsql/"):
        return f"postgresql://{pg_user_q}:{pg_password_q}@/{pg_db}?host={quote_plus(pg_host)}"
    return f"postgresql://{pg_user_q}:{pg_password_q}@{pg_host}:{pg_port}/{pg_db}"


_engine = None
_SessionLocal = None


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        _engine = create_engine(database_url())
    return _engine


def _get_session_local() -> SessionMaker:
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=get_engine())
    return _SessionLocal


def dispose_engine() -> None:
    global _engine, _SessionLocal
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _SessionLocal = None


def get_db_session() -> Generator[Session, None, None]:
    SessionLocal = _get_session_local()
    with SessionLocal() as db_session:
        yield db_session


DBSessionDependency = Annotated[Session, Depends(get_db_session)]

from collections.abc import Generator
from typing import Annotated
from urllib.parse import quote_plus

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.api.config.environment_configuration import environment_configuration


def database_url() -> str:
    pg_user = environment_configuration.pg_user
    pg_password = environment_configuration.pg_password
    pg_host = environment_configuration.pg_host
    pg_port = environment_configuration.pg_port
    pg_db = environment_configuration.pg_db

    pg_user_q = quote_plus(pg_user)
    pg_password_q = quote_plus(pg_password)

    # Cloud Run + Cloud SQL: connect via Unix domain socket mounted at /cloudsql/<connectionName>
    if pg_host.startswith("/cloudsql/"):
        return f"postgresql://{pg_user_q}:{pg_password_q}@/{pg_db}?host={quote_plus(pg_host)}"
    return f"postgresql://{pg_user_q}:{pg_password_q}@{pg_host}:{pg_port}/{pg_db}"


DATABASE_URL = database_url()

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db_session() -> Generator[Session, None, None]:
    db_session: Session = SessionLocal()
    try:
        yield db_session
    finally:
        db_session.close()


DBSessionDependency = Annotated[Session, Depends(get_db_session)]

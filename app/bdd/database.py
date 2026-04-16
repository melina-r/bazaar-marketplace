import os
from urllib.parse import quote_plus

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()


def _database_url() -> str:
    user = os.environ["DATABASE_USER"]
    password = os.environ["DATABASE_PASSWORD"]
    host = os.environ["DATABASE_HOST"]
    db_name = os.environ["DATABASE_NAME"]

    user_q = quote_plus(user)
    password_q = quote_plus(password)

    # Cloud Run + Cloud SQL: connect via Unix domain socket mounted at /cloudsql/<connectionName>
    if host.startswith("/cloudsql/"):
        return f"postgresql://{user_q}:{password_q}@/{db_name}?host={quote_plus(host)}"

    port = os.environ["DATABASE_PORT"]
    return f"postgresql://{user_q}:{password_q}@{host}:{port}/{db_name}"


DATABASE_URL = _database_url()

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass

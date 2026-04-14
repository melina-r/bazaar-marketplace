import os
from logging.config import fileConfig
from urllib.parse import quote_plus

from sqlalchemy import create_engine

from alembic import context
from app.bdd.repositories.models import Base  # noqa: F401 — triggers model registration

config = context.config
fileConfig(str(config.config_file_name))

target_metadata = Base.metadata


def get_url() -> str:
    user = os.environ["DATABASE_USER"]
    password = os.environ["DATABASE_PASSWORD"]
    host = os.environ["DATABASE_HOST"]
    db_name = os.environ["DATABASE_NAME"]

    user_q = quote_plus(user)
    password_q = quote_plus(password)

    if host.startswith("/cloudsql/"):
        return f"postgresql://{user_q}:{password_q}@/{db_name}?host={quote_plus(host)}"

    port = os.environ["DATABASE_PORT"]
    return f"postgresql://{user_q}:{password_q}@{host}:{port}/{db_name}"


def run_migrations_offline() -> None:
    context.configure(url=get_url(), target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = create_engine(get_url())
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

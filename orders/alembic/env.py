import os
from logging.config import fileConfig
from pathlib import Path

from sqlalchemy import create_engine

from alembic import context
from app.api.dependencies.database import database_url
from app.repositories.models import Base

config = context.config
fileConfig(str(config.config_file_name))

target_metadata = Base.metadata

VERSIONS_DIR = Path(__file__).parent / "versions"


def _next_sequential_rev_id() -> str:
    existing_ids: list[int] = []
    for filename in os.listdir(VERSIONS_DIR):
        if not filename.endswith(".py") or filename.startswith("_"):
            continue
        rev_part = filename.split("_", 1)[0]
        try:
            existing_ids.append(int(rev_part))
        except ValueError:
            continue
    next_id = (max(existing_ids) + 1) if existing_ids else 1
    return f"{next_id:04d}"


def _process_revision_directives(context, revision, directives) -> None:  # type: ignore[no-untyped-def]
    if not directives:
        return
    new_rev_id = _next_sequential_rev_id()
    for directive in directives:
        directive.rev_id = new_rev_id


def run_migrations_offline() -> None:
    context.configure(
        url=database_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        process_revision_directives=_process_revision_directives,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = create_engine(database_url())
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            process_revision_directives=_process_revision_directives,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

"""create user_profiles table

Revision ID: 0001_create_user_profiles
Revises:
Create Date: 2026-04-16
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0001_create_user_profiles"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "user_profiles",
        sa.Column("id", sa.BigInteger(), primary_key=True),
        sa.Column("auth_user_id", sa.String(length=255), nullable=False),
        sa.Column("username", sa.String(length=255), nullable=False),
        sa.Column("first_name", sa.String(length=255), nullable=False),
        sa.Column("last_name", sa.String(length=255), nullable=False),
        sa.Column("image_uri", sa.String(length=255), nullable=False),
        sa.Column("dni", sa.String(length=255), nullable=False),
        sa.Column("location", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("auth_user_id", name="uq_user_profiles_auth_user_id"),
    )
    op.create_index(
        "ix_user_profiles_auth_user_id",
        "user_profiles",
        ["auth_user_id"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index("ix_user_profiles_auth_user_id", table_name="user_profiles")
    op.drop_table("user_profiles")

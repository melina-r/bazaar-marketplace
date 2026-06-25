"""create review_summaries table

Revision ID: 0004
Revises: 0003
Create Date: 2026-05-27

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "review_summaries",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("entity_type", sa.String(length=50), nullable=False),
        sa.Column("entity_id", sa.String(length=255), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("reviews_count", sa.SmallInteger(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.UniqueConstraint(
            "entity_type",
            "entity_id",
            name="uq_review_summaries_entity_type_entity_id",
        ),
    )
    op.create_index(
        "ix_review_summaries_entity_id",
        "review_summaries",
        ["entity_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_review_summaries_entity_id", table_name="review_summaries")
    op.drop_table("review_summaries")

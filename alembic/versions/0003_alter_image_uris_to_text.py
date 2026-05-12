"""alter image_uris column to text

Revision ID: 0003
Revises: 979ce9673afe
Create Date: 2026-05-12

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003"
down_revision: str | None = "979ce9673afe"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column(
        "products",
        "image_uris",
        existing_type=sa.String(length=255),
        type_=sa.Text(),
        existing_nullable=False,
    )


def downgrade() -> None:
    op.alter_column(
        "products",
        "image_uris",
        existing_type=sa.Text(),
        type_=sa.String(length=255),
        existing_nullable=False,
    )

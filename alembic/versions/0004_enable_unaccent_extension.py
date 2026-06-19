"""enable unaccent extension

Revision ID: 71b34098ea64
Revises: 1fa709577251
Create Date: 2026-06-19 23:11:50.396821

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '71b34098ea64'
down_revision: Union[str, None] = '1fa709577251'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent")


def downgrade() -> None:
    op.execute("DROP EXTENSION IF EXISTS unaccent")

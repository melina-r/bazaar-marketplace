"""drop buyer_id from payments

Revision ID: a1b2c3d4e5f6
Revises: 8738f6a15c75
Create Date: 2026-05-31 04:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = '8738f6a15c75'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_index(op.f('ix_payments_buyer_id'), table_name='payments')
    op.drop_column('payments', 'buyer_id')


def downgrade() -> None:
    op.add_column('payments', sa.Column('buyer_id', sa.VARCHAR(length=255), autoincrement=False, nullable=True))
    op.alter_column('payments', 'buyer_id', nullable=False)
    op.create_index(op.f('ix_payments_buyer_id'), 'payments', ['buyer_id'], unique=False)

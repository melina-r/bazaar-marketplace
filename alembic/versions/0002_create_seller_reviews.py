"""create seller_reviews table

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-27

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "seller_reviews",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("order_id", sa.String(length=255), nullable=False),
        sa.Column("seller_id", sa.String(length=255), nullable=False),
        sa.Column("buyer_profile_id", sa.String(length=255), nullable=False),
        sa.Column("score", sa.SmallInteger(), nullable=False),
        sa.Column("comment", sa.String(length=1000), nullable=True),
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
        sa.CheckConstraint(
            "score BETWEEN 1 AND 5",
            name="ck_seller_reviews_score_range",
        ),
        sa.UniqueConstraint(
            "order_id",
            "buyer_profile_id",
            name="uq_seller_reviews_order_buyer",
        ),
    )
    op.create_index(
        "ix_seller_reviews_order_id",
        "seller_reviews",
        ["order_id"],
    )
    op.create_index(
        "ix_seller_reviews_seller_id",
        "seller_reviews",
        ["seller_id"],
    )
    op.create_index(
        "ix_seller_reviews_buyer_profile_id",
        "seller_reviews",
        ["buyer_profile_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_seller_reviews_buyer_profile_id", table_name="seller_reviews")
    op.drop_index("ix_seller_reviews_seller_id", table_name="seller_reviews")
    op.drop_index("ix_seller_reviews_order_id", table_name="seller_reviews")
    op.drop_table("seller_reviews")

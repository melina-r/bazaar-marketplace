"""create product_reviews table

Revision ID: 0001
Revises:
Create Date: 2026-05-20

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "product_reviews",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("order_id", sa.String(length=255), nullable=False),
        sa.Column("product_id", sa.String(length=255), nullable=False),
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
            name="ck_product_reviews_score_range",
        ),
        sa.UniqueConstraint(
            "order_id",
            "product_id",
            "buyer_profile_id",
            name="uq_product_reviews_order_product_buyer",
        ),
    )
    op.create_index(
        "ix_product_reviews_order_id",
        "product_reviews",
        ["order_id"],
    )
    op.create_index(
        "ix_product_reviews_product_id",
        "product_reviews",
        ["product_id"],
    )
    op.create_index(
        "ix_product_reviews_buyer_profile_id",
        "product_reviews",
        ["buyer_profile_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_product_reviews_buyer_profile_id", table_name="product_reviews")
    op.drop_index("ix_product_reviews_product_id", table_name="product_reviews")
    op.drop_index("ix_product_reviews_order_id", table_name="product_reviews")
    op.drop_table("product_reviews")

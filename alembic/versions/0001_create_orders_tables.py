"""create orders tables

Revision ID: 0001
Revises:
Create Date: 2026-05-27

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB, UUID

# revision identifiers, used by Alembic.
revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "orders",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("buyer_id", sa.String(255), nullable=False),
        sa.Column("total_amount", sa.Numeric(10, 2), nullable=False),
        sa.Column("status", sa.String(255), nullable=False),
        sa.Column("shipping_address", sa.String(1000), nullable=False),
        sa.Column("receiver_name", sa.String(255), nullable=False),
        sa.Column("billing_info", sa.String(1000), nullable=False),
        sa.Column("payment_session_id", sa.String(255), nullable=True),
        sa.Column("payment_link", sa.String(1000), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_orders_buyer_id", "orders", ["buyer_id"])
    op.create_index(
        "uniq_buyer_active_order",
        "orders",
        ["buyer_id"],
        unique=True,
        postgresql_where=sa.text("status = 'PENDING'"),
    )

    op.create_table(
        "fulfillments",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "order_id",
            UUID(as_uuid=True),
            sa.ForeignKey("orders.id"),
            nullable=False,
        ),
        sa.Column("seller_id", sa.String(255), nullable=False),
        sa.Column("status", sa.String(255), nullable=False),
        sa.Column("tracking_code", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_fulfillments_seller_id", "fulfillments", ["seller_id"])

    op.create_table(
        "order_items",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "fulfillment_id",
            UUID(as_uuid=True),
            sa.ForeignKey("fulfillments.id"),
            nullable=False,
        ),
        sa.Column("product_id", sa.String(255), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("unit_price", sa.Numeric(10, 2), nullable=False),
    )

    op.create_table(
        "order_status_history_records",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "order_id",
            UUID(as_uuid=True),
            sa.ForeignKey("orders.id"),
            nullable=False,
        ),
        sa.Column("from_status", sa.String(255), nullable=True),
        sa.Column("to_status", sa.String(255), nullable=False),
        sa.Column("actor_type", sa.String(255), nullable=False),
        sa.Column("actor_id", sa.String(255), nullable=True),
        sa.Column("reason", sa.String(255), nullable=True),
        sa.Column("metadata", JSONB(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "fulfillment_status_history_records",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "fulfillment_id",
            UUID(as_uuid=True),
            sa.ForeignKey("fulfillments.id"),
            nullable=False,
        ),
        sa.Column("from_status", sa.String(255), nullable=True),
        sa.Column("to_status", sa.String(255), nullable=False),
        sa.Column("actor_type", sa.String(255), nullable=False),
        sa.Column("actor_id", sa.String(255), nullable=False),
        sa.Column("metadata", JSONB(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("fulfillment_status_history_records")
    op.drop_table("order_status_history_records")
    op.drop_table("order_items")
    op.drop_index("ix_fulfillments_seller_id", table_name="fulfillments")
    op.drop_table("fulfillments")
    op.drop_index("uniq_buyer_active_order", table_name="orders")
    op.drop_index("ix_orders_buyer_id", table_name="orders")
    op.drop_table("orders")

"""seller review unique per seller within an order

An order can contain fulfillments from several sellers, so a buyer must be able
to review each seller of the order. Replace the (order_id, buyer_profile_id)
uniqueness with (order_id, seller_id, buyer_profile_id).

Revision ID: 0003
Revises: 0002
Create Date: 2026-06-20

"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(
        "uq_seller_reviews_order_buyer",
        "seller_reviews",
        type_="unique",
    )
    op.create_unique_constraint(
        "uq_seller_reviews_order_seller_buyer",
        "seller_reviews",
        ["order_id", "seller_id", "buyer_profile_id"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_seller_reviews_order_seller_buyer",
        "seller_reviews",
        type_="unique",
    )
    op.create_unique_constraint(
        "uq_seller_reviews_order_buyer",
        "seller_reviews",
        ["order_id", "buyer_profile_id"],
    )

"""add user stickers and enlarge comment gif ids

Revision ID: e5f6a7b8c9d0
Revises: 4349376f9b1f
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e5f6a7b8c9d0"
down_revision: Union[str, None] = "4349376f9b1f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_stickers",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("file_url", sa.String(length=512), nullable=False),
        sa.Column("file_key", sa.String(length=255), nullable=False),
        sa.Column("mime_type", sa.String(length=32), nullable=False),
        sa.Column("file_size", sa.BigInteger(), nullable=False),
        sa.Column("file_hash", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.UniqueConstraint("user_id", "file_hash", name="uq_user_stickers_user_hash"),
    )
    op.create_index("ix_user_stickers_user_id", "user_stickers", ["user_id"])
    op.alter_column("comments", "gif_id", existing_type=sa.String(length=40), type_=sa.String(length=1024), existing_nullable=True)


def downgrade() -> None:
    op.alter_column("comments", "gif_id", existing_type=sa.String(length=1024), type_=sa.String(length=40), existing_nullable=True)
    op.drop_index("ix_user_stickers_user_id", table_name="user_stickers")
    op.drop_table("user_stickers")

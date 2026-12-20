"""oauth accounts"""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0001"


def upgrade() -> None:
    op.create_table(
        "oauthaccount",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("provider", sa.String(), nullable=False),
        sa.Column("subject", sa.String(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["user.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("provider", "subject"),
    )
    with op.batch_alter_table("user") as batch_op:
        batch_op.alter_column("password_hash", existing_type=sa.String(), nullable=True)


def downgrade() -> None:
    with op.batch_alter_table("user") as batch_op:
        batch_op.alter_column("password_hash", existing_type=sa.String(), nullable=False)
    op.drop_table("oauthaccount")

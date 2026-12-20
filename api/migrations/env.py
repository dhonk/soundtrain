from typing import Literal

from alembic import context
from alembic.autogenerate.api import AutogenContext
from sqlalchemy import Connection
from sqlmodel import SQLModel
from sqlmodel.sql.sqltypes import AutoString, UTCDateTime

from app.config.settings import get_settings
from app.db.engine import make_engine


def _render_item(kind: str, obj: object, _: AutogenContext) -> str | Literal[False]:
    """Render SQLModel column types as plain SQLAlchemy ones so revisions need no sqlmodel."""
    if kind == "type" and isinstance(obj, AutoString):
        return "sa.String()"
    if kind == "type" and isinstance(obj, UTCDateTime):
        return "sa.DateTime(timezone=True)"
    return False


def _run(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=SQLModel.metadata,
        render_as_batch=True,
        render_item=_render_item,
    )
    with context.begin_transaction():
        context.run_migrations()


_connection: Connection | None = context.config.attributes.get("connection")
if _connection is None:
    with make_engine(get_settings().database_url).connect() as connection:
        _run(connection)
else:
    _run(_connection)

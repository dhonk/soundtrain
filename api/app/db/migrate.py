from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect

PYPROJECT = Path(__file__).parents[2] / "pyproject.toml"
INITIAL_REVISION = "0001"


def migrate(engine: Engine) -> None:
    """Upgrade to head; stamp DBs made by the old create_all first so nothing is recreated."""
    config = Config(toml_file=PYPROJECT)
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        tables = inspect(connection).get_table_names()
        if "user" in tables and "alembic_version" not in tables:
            command.stamp(config, INITIAL_REVISION)
        command.upgrade(config, "head")

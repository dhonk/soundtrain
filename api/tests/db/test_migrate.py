from pathlib import Path

from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
from sqlalchemy import Engine, text
from sqlmodel import Session, SQLModel

from app.config.settings import Settings
from app.db.engine import make_engine
from app.db.migrate import PYPROJECT, migrate
from app.db.models import User
from app.main import create_app

LEGACY_TABLES = ("user", "authsession", "question", "round")


def _engine(tmp_path: Path) -> Engine:
    return make_engine(f"sqlite:///{tmp_path / 'test.db'}")


def _revision(engine: Engine) -> str | None:
    with engine.connect() as connection:
        return MigrationContext.configure(connection).get_current_revision()


def _head() -> str | None:
    return ScriptDirectory.from_config(Config(toml_file=PYPROJECT)).get_current_head()


def test_upgraded_schema_matches_models(tmp_path: Path) -> None:
    engine = _engine(tmp_path)
    migrate(engine)
    with engine.connect() as connection:
        assert compare_metadata(MigrationContext.configure(connection), SQLModel.metadata) == []


def test_create_all_db_is_stamped_and_keeps_data(tmp_path: Path) -> None:
    engine = _engine(tmp_path)
    legacy = [SQLModel.metadata.tables[name] for name in LEGACY_TABLES]
    SQLModel.metadata.create_all(engine, tables=legacy)
    with Session(engine) as session:
        session.add(User(username="ann", password_hash="h"))
        session.commit()
    migrate(engine)
    assert _revision(engine) == _head()
    with engine.connect() as connection:
        assert connection.execute(text("SELECT username FROM user")).scalar_one() == "ann"


def test_app_startup_creates_db_at_head(tmp_path: Path) -> None:
    url = f"sqlite:///{tmp_path / 'fresh.db'}"
    with TestClient(create_app(Settings(database_url=url))):
        pass
    assert _revision(make_engine(url)) == _head()

from pathlib import Path

from sqlalchemy import inspect

from app.db.engine import make_engine, migrate


def test_migrate_adds_level_column_once(tmp_path: Path) -> None:
    engine = make_engine(f"sqlite:///{tmp_path / 'old.db'}")
    with engine.begin() as conn:
        conn.exec_driver_sql("CREATE TABLE question (id INTEGER PRIMARY KEY)")
        conn.exec_driver_sql("INSERT INTO question (id) VALUES (1)")

    migrate(engine)
    migrate(engine)

    assert "level" in {c["name"] for c in inspect(engine).get_columns("question")}
    with engine.connect() as conn:
        assert conn.exec_driver_sql("SELECT level FROM question").scalar() == 1

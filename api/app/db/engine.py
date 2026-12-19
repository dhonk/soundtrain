from collections.abc import Iterator

from fastapi import Request
from sqlalchemy import Engine, inspect
from sqlmodel import Session, create_engine


def make_engine(url: str) -> Engine:
    return create_engine(url, connect_args={"check_same_thread": False})


def migrate(engine: Engine) -> None:
    """Add columns that create_all can't add to existing tables."""
    with engine.begin() as conn:
        if "level" not in {c["name"] for c in inspect(conn).get_columns("question")}:
            conn.exec_driver_sql("ALTER TABLE question ADD COLUMN level INTEGER NOT NULL DEFAULT 1")


def get_session(request: Request) -> Iterator[Session]:
    engine: Engine = request.app.state.engine
    with Session(engine) as session:
        yield session

from collections.abc import Iterator

import pytest
from sqlalchemy import Engine
from sqlmodel import Session as DbSession
from sqlmodel import SQLModel

from app.db.engine import make_engine


@pytest.fixture
def engine() -> Engine:
    engine = make_engine("sqlite://")
    SQLModel.metadata.create_all(engine)
    return engine


@pytest.fixture
def db(engine: Engine) -> Iterator[DbSession]:
    with DbSession(engine) as session:
        yield session

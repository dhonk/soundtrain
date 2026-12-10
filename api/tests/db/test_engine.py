import threading
from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, text
from sqlmodel import Session as DbSession

from app.db.engine import get_session, make_engine


def test_sqlite_engine_works_across_threads() -> None:
    engine = make_engine("sqlite://")
    results: list[int] = []

    def query() -> None:
        with engine.connect() as conn:
            results.append(conn.execute(text("SELECT 1")).scalar_one())

    thread = threading.Thread(target=query)
    thread.start()
    thread.join()

    assert results == [1]


def test_get_session_uses_app_engine(engine: Engine) -> None:
    app = FastAPI()
    app.state.engine = engine

    @app.get("/one")
    def one(session: Annotated[DbSession, Depends(get_session)]) -> bool:
        return session.get_bind() is engine

    assert TestClient(app).get("/one").json() is True

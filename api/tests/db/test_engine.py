from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlmodel import Session

from app.db.engine import get_session


def test_get_session_uses_app_engine(engine: Engine) -> None:
    app = FastAPI()
    app.state.engine = engine

    @app.get("/one")
    def one(session: Annotated[Session, Depends(get_session)]) -> bool:
        return session.get_bind() is engine

    assert TestClient(app).get("/one").json() is True

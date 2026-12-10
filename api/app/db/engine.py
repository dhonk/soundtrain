from collections.abc import Iterator

from fastapi import Request
from sqlalchemy import Engine, StaticPool, make_url
from sqlmodel import Session, create_engine


def make_engine(url: str) -> Engine:
    if not url.startswith("sqlite"):
        return create_engine(url)
    # In-memory SQLite lives in one connection; StaticPool shares it across threads.
    in_memory = make_url(url).database in (None, "", ":memory:")
    return create_engine(
        url,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool if in_memory else None,
    )


def get_session(request: Request) -> Iterator[Session]:
    engine: Engine = request.app.state.engine
    with Session(engine) as session:
        yield session

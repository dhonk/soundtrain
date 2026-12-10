import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session as DbSession
from sqlmodel import select

from app.db.models import Session, User


def test_user_round_trips(db: DbSession) -> None:
    db.add(User(username="ann", password_hash="h"))
    db.commit()

    user = db.exec(select(User).where(User.username == "ann")).one()

    assert user.id is not None
    assert user.password_hash == "h"


def test_username_is_unique(db: DbSession) -> None:
    db.add(User(username="ann", password_hash="h"))
    db.commit()
    db.add(User(username="ann", password_hash="x"))

    with pytest.raises(IntegrityError):
        db.commit()


def test_session_links_to_user(db: DbSession) -> None:
    user = User(username="ann", password_hash="h")
    db.add(user)
    db.commit()
    db.refresh(user)
    assert user.id is not None
    db.add(Session(token="t", user_id=user.id))
    db.commit()

    session = db.get(Session, "t")

    assert session is not None
    assert session.user_id == user.id

import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.db.models import User


def test_username_is_unique(db: Session) -> None:
    user = User(username="ann", password_hash="h")
    db.add(user)
    db.commit()
    assert user.id is not None
    db.add(User(username="ann", password_hash="x"))

    with pytest.raises(IntegrityError):
        db.commit()

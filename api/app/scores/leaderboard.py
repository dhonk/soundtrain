from fastapi import APIRouter
from pydantic import BaseModel
from sqlmodel import col, func, select

from app.auth.routes import CurrentUser, DbSession
from app.db.models import Question, User

router = APIRouter(prefix="/leaderboard")


class Entry(BaseModel):
    username: str
    correct: int


@router.get("")
def leaderboard(_: CurrentUser, db: DbSession) -> list[Entry]:
    correct = func.count().label("correct")
    rows = db.exec(
        select(User.username, correct)
        .join(Question, col(Question.user_id) == col(User.id))
        .where(col(Question.correct).is_(True))
        .group_by(col(User.id))
        .order_by(correct.desc(), col(User.username))
        .limit(10)
    )
    return [Entry(username=name, correct=n) for name, n in rows]

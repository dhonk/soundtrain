from typing import get_args

from fastapi import APIRouter

from app.auth.routes import CurrentUser, DbSession
from app.questions.schemas import Category, Score
from app.scores.stats import user_score

router = APIRouter(prefix="/scores")


@router.get("")
def scores(user: CurrentUser, db: DbSession) -> list[Score]:
    return [user_score(db, user.id, c) for c in get_args(Category.__value__)]

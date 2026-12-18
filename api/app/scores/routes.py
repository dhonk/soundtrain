from fastapi import APIRouter

from app.auth.routes import CurrentUser, DbSession, user_id
from app.questions.generators import GENERATORS
from app.questions.schemas import Score
from app.scores.stats import user_score

router = APIRouter(prefix="/scores")


@router.get("")
def scores(user: CurrentUser, db: DbSession) -> list[Score]:
    return [user_score(db, user_id(user), c) for c in GENERATORS]

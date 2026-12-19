from fastapi import APIRouter, status
from sqlmodel import col, select

from app.auth.routes import CurrentUser, DbSession, user_id
from app.db.models import Round
from app.rounds.schemas import RoundCreate, RoundOut

router = APIRouter(prefix="/rounds")
RECENT = 20


@router.post("", status_code=status.HTTP_201_CREATED)
def save_round(body: RoundCreate, user: CurrentUser, db: DbSession) -> RoundOut:
    round_ = Round(user_id=user_id(user), **body.model_dump())
    db.add(round_)
    db.commit()
    return RoundOut.model_validate(round_, from_attributes=True)


@router.get("")
def rounds(user: CurrentUser, db: DbSession) -> list[RoundOut]:
    query = (
        select(Round)
        .where(Round.user_id == user_id(user))
        .order_by(col(Round.finished_at).desc(), col(Round.id).desc())
        .limit(RECENT)
    )
    return [RoundOut.model_validate(r, from_attributes=True) for r in db.exec(query)]

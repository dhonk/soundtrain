from datetime import UTC, datetime
from typing import Self

from fastapi import APIRouter, status
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlmodel import col, select

from app.auth.routes import CurrentUser, DbSession, user_id
from app.db.models import Round
from app.questions.schemas import Category

router = APIRouter(prefix="/rounds")


class RoundCreate(BaseModel):
    category: Category
    correct: int = Field(ge=0)
    total: int = Field(ge=1, le=50)

    @model_validator(mode="after")
    def _correct_within_total(self) -> Self:
        if self.correct > self.total:
            raise ValueError("correct exceeds total")
        return self


class RoundOut(RoundCreate):
    id: int
    finished_at: datetime

    @field_validator("finished_at")
    @classmethod
    def _as_utc(cls, value: datetime) -> datetime:
        return value.replace(tzinfo=UTC)


@router.post("", status_code=status.HTTP_201_CREATED)
def save_round(body: RoundCreate, user: CurrentUser, db: DbSession) -> RoundOut:
    round_ = Round(user_id=user_id(user), **body.model_dump())
    db.add(round_)
    db.commit()
    return RoundOut.model_validate(round_, from_attributes=True)


@router.get("")
def rounds(user: CurrentUser, db: DbSession) -> list[RoundOut]:
    query = (
        select(Round).where(Round.user_id == user_id(user)).order_by(col(Round.id).desc()).limit(20)
    )
    return [RoundOut.model_validate(r, from_attributes=True) for r in db.exec(query)]

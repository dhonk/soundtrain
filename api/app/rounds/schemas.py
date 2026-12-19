from datetime import UTC, datetime
from typing import Self

from pydantic import BaseModel, Field, field_validator, model_validator

from app.questions.schemas import Category


class RoundCreate(BaseModel):
    category: Category
    correct: int = Field(ge=0)
    total: int = Field(ge=1, le=50)

    @model_validator(mode="after")
    def _correct_within_total(self) -> Self:
        if self.correct > self.total:
            raise ValueError("correct exceeds total")
        return self


class RoundOut(BaseModel):
    id: int
    category: Category
    correct: int
    total: int
    finished_at: datetime

    @field_validator("finished_at")
    @classmethod
    def _as_utc(cls, value: datetime) -> datetime:
        return value.replace(tzinfo=UTC)

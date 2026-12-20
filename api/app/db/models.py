from datetime import UTC, datetime

from sqlmodel import JSON, Column, Field, SQLModel, UniqueConstraint


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(unique=True)
    password_hash: str | None = None


class OAuthAccount(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("provider", "subject"),)
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    provider: str
    subject: str


class AuthSession(SQLModel, table=True):
    token: str = Field(primary_key=True)
    user_id: int = Field(foreign_key="user.id")


class Question(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    category: str
    play: list[list[int]] = Field(sa_column=Column(JSON))
    shown: list[int] = Field(sa_column=Column(JSON))
    choices: list[str] = Field(sa_column=Column(JSON))
    answer_length: int
    solution: list[int] | str = Field(sa_column=Column(JSON))
    correct: bool | None = None


class Round(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    category: str
    correct: int
    total: int
    finished_at: datetime = Field(default_factory=lambda: datetime.now(UTC))

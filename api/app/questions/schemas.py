from typing import Literal

from pydantic import BaseModel

type Category = Literal["interval", "harmony", "chord", "melody"]


class QuestionCreate(BaseModel):
    category: Category


class QuestionOut(BaseModel):
    id: int
    category: Category
    play: list[list[int]]
    shown: list[int]
    choices: list[str]
    answer_length: int
    level: int


class Answer(BaseModel):
    guess: list[int] | str


class Score(BaseModel):
    category: Category
    attempts: int
    correct: int
    streak: int
    best_streak: int


class AnswerOut(BaseModel):
    correct: bool
    solution: list[int] | str
    score: Score

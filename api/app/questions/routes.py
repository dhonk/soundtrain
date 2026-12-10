from dataclasses import asdict
from random import Random

from fastapi import APIRouter, HTTPException, status
from sqlmodel import col, select

from app.auth.routes import CurrentUser, DbSession
from app.db.models import Question, User
from app.questions.generators import GENERATORS
from app.questions.schemas import Answer, AnswerOut, QuestionCreate, QuestionOut, Score
from app.scores.stats import stats

router = APIRouter(prefix="/questions")
_rng = Random()  # noqa: S311 - ear training, not crypto


def _user_id(user: User) -> int:
    if user.id is None:
        raise RuntimeError("User has no id")
    return user.id


@router.post("", status_code=status.HTTP_201_CREATED)
def create_question(body: QuestionCreate, user: CurrentUser, db: DbSession) -> QuestionOut:
    generated = GENERATORS[body.category](_rng)
    question = Question(user_id=_user_id(user), category=body.category, **asdict(generated))
    db.add(question)
    db.commit()
    return QuestionOut.model_validate(question, from_attributes=True)


@router.post("/{question_id}/answer")
def answer(question_id: int, body: Answer, user: CurrentUser, db: DbSession) -> AnswerOut:
    question = db.get(Question, question_id)
    if question is None or question.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    if question.correct is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Already answered")
    question.correct = body.guess == question.solution
    db.add(question)
    db.commit()
    answered = db.exec(
        select(Question)
        .where(Question.user_id == user.id, Question.category == question.category)
        .order_by(col(Question.id))
    ).all()
    results = stats(q.correct for q in answered if q.correct is not None)
    score = Score.model_validate({"category": question.category, **asdict(results)})
    return AnswerOut(correct=question.correct, solution=question.solution, score=score)

from collections.abc import Iterable

from sqlmodel import Session, col, select

from app.db.models import Question
from app.questions.schemas import Score


def stats(category: str, results: Iterable[bool]) -> Score:
    """Score from answer results, oldest first."""
    attempts = correct = streak = best = 0
    for ok in results:
        attempts += 1
        correct += ok
        streak = streak + 1 if ok else 0
        best = max(best, streak)
    fields = {"attempts": attempts, "correct": correct, "streak": streak, "best_streak": best}
    return Score.model_validate({"category": category, **fields})


def user_score(db: Session, user_id: int | None, category: str) -> Score:
    """Score from a user's answered questions in a category."""
    answered = db.exec(
        select(Question.correct)
        .where(Question.user_id == user_id, Question.category == category)
        .order_by(col(Question.id))
    )
    return stats(category, (ok for ok in answered if ok is not None))

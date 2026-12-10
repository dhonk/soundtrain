from collections.abc import Iterable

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

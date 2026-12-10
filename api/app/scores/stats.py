from collections.abc import Iterable
from dataclasses import dataclass


@dataclass(frozen=True)
class Stats:
    attempts: int
    correct: int
    streak: int
    best_streak: int


def stats(results: Iterable[bool]) -> Stats:
    """Score from answer results, oldest first."""
    attempts = correct = streak = best = 0
    for ok in results:
        attempts += 1
        correct += ok
        streak = streak + 1 if ok else 0
        best = max(best, streak)
    return Stats(attempts=attempts, correct=correct, streak=streak, best_streak=best)

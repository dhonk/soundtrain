import pytest

from app.scores.stats import Stats, stats


@pytest.mark.parametrize(
    ("results", "expected"),
    [
        ([], Stats(attempts=0, correct=0, streak=0, best_streak=0)),
        ([True, True, False, True], Stats(attempts=4, correct=3, streak=1, best_streak=2)),
        ([False, True, True, True], Stats(attempts=4, correct=3, streak=3, best_streak=3)),
        ([True, False], Stats(attempts=2, correct=1, streak=0, best_streak=1)),
    ],
)
def test_stats(results: list[bool], expected: Stats) -> None:
    assert stats(results) == expected

import pytest

from app.scores.stats import stats


@pytest.mark.parametrize(
    ("results", "expected"),
    [
        ([], (0, 0, 0, 0)),
        ([True, True, False, True], (4, 3, 1, 2)),
        ([False, True, True, True], (4, 3, 3, 3)),
        ([True, False], (2, 1, 0, 1)),
    ],
)
def test_stats(results: list[bool], expected: tuple[int, int, int, int]) -> None:
    score = stats("chord", results)

    assert score.category == "chord"
    assert (score.attempts, score.correct, score.streak, score.best_streak) == expected

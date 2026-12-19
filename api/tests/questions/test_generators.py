import random
from collections.abc import Iterator

import pytest

from app.questions.generators import GENERATORS, chord_question, harmony, interval, melody
from app.theory.chords import QUALITY_OFFSETS
from app.theory.keys import LEVELS, major_scale

ALL_LEVELS = range(1, len(LEVELS) + 1)


def _rngs() -> Iterator[random.Random]:
    return (random.Random(seed) for seed in range(200))  # noqa: S311


def _in_level_key(notes: list[int], level: int) -> bool:
    return any(set(notes) <= set(major_scale(key)) for key in LEVELS[level - 1])


@pytest.mark.parametrize("level", ALL_LEVELS)
def test_interval(level: int) -> None:
    for rng in _rngs():
        q = interval(rng, level)
        assert [len(g) for g in q.play] == [1, 1]
        a, b = q.play[0][0], q.play[1][0]
        assert _in_level_key([a, b], level)
        assert (q.shown, q.choices, q.answer_length, q.solution) == ([a], [], 1, [b])


@pytest.mark.parametrize("level", ALL_LEVELS)
def test_harmony(level: int) -> None:
    for rng in _rngs():
        q = harmony(rng, level)
        assert len(q.play) == 1
        a, b = q.play[0]
        assert _in_level_key([a, b], level)
        assert a <= b
        assert (q.shown, q.choices, q.answer_length, q.solution) == ([a], [], 1, [b])


@pytest.mark.parametrize(
    ("level", "qualities"),
    [(1, {"maj", "min"}), (2, {"maj", "min", "dim", "aug"}), (3, set(QUALITY_OFFSETS))]
    + [(n, set(QUALITY_OFFSETS)) for n in range(4, len(LEVELS) + 1)],
)
def test_chord(level: int, qualities: set[str]) -> None:
    seen: set[str] = set()
    for rng in _rngs():
        q = chord_question(rng, level)
        assert len(q.play) == 1
        root = q.play[0][0]
        assert 60 <= root <= 67
        assert (q.solution, tuple(n - root for n in q.play[0])) in QUALITY_OFFSETS.items()
        assert (q.shown, q.choices, q.answer_length) == ([], list(QUALITY_OFFSETS), 0)
        seen.add(str(q.solution))
    assert seen == qualities


@pytest.mark.parametrize("level", ALL_LEVELS)
def test_melody(level: int) -> None:
    for rng in _rngs():
        q = melody(rng, level)
        assert [len(g) for g in q.play] == [1, 1, 1, 1]
        notes = [g[0] for g in q.play]
        assert _in_level_key(notes, level)
        assert (q.shown, q.choices, q.answer_length, q.solution) == (notes[:1], [], 3, notes[1:])


def test_first_level_is_c_major() -> None:
    c_major = set(major_scale(0))
    for gen in (interval, harmony, melody):
        assert all({n for g in gen(rng, 1).play for n in g} <= c_major for rng in _rngs())


def test_map_varies() -> None:
    for gen in GENERATORS.values():
        assert len({str(gen(rng, 1).play) for rng in _rngs()}) > 1

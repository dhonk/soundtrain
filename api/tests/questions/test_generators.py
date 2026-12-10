import random
from collections.abc import Iterator
from typing import get_args

from app.questions.generators import (
    GENERATORS,
    Category,
    Generated,
    chord_question,
    harmony,
    interval,
    melody,
)
from app.theory.chords import QUALITY_OFFSETS
from app.theory.pitch import C_MAJOR, MAX_PITCH, MIN_PITCH


def _rngs() -> Iterator[random.Random]:
    return (random.Random(seed) for seed in range(200))  # noqa: S311 - not crypto


def _in_range(notes: list[int]) -> bool:
    return all(MIN_PITCH <= n <= MAX_PITCH for n in notes)


def test_interval() -> None:
    for rng in _rngs():
        q = interval(rng)
        assert [len(g) for g in q.play] == [1, 1]
        a, b = q.play[0][0], q.play[1][0]
        assert _in_range([a, b])
        assert (q.shown, q.choices, q.answer_length, q.solution) == ([a], [], 1, [b])


def test_harmony() -> None:
    for rng in _rngs():
        q = harmony(rng)
        assert len(q.play) == 1
        a, b = q.play[0]
        assert _in_range([a, b])
        assert a <= b
        assert (q.shown, q.choices, q.answer_length, q.solution) == ([a], [], 1, [b])


def test_chord() -> None:
    for rng in _rngs():
        q = chord_question(rng)
        assert len(q.play) == 1
        root = q.play[0][0]
        assert 60 <= root <= 67
        assert (q.solution, tuple(n - root for n in q.play[0])) in QUALITY_OFFSETS.items()
        assert (q.shown, q.choices, q.answer_length) == ([], list(QUALITY_OFFSETS), 0)


def test_melody() -> None:
    for rng in _rngs():
        q = melody(rng)
        assert [len(g) for g in q.play] == [1, 1, 1, 1]
        notes = [g[0] for g in q.play]
        assert all(n in C_MAJOR for n in notes)
        assert (q.shown, q.choices, q.answer_length, q.solution) == (notes[:1], [], 3, notes[1:])


def test_map_covers_every_category_and_varies() -> None:
    assert set(GENERATORS) == set(get_args(Category.__value__))
    for gen in GENERATORS.values():
        assert isinstance(gen(next(_rngs())), Generated)
        assert len({str(gen(rng).play) for rng in _rngs()}) > 1

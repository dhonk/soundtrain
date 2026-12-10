from collections.abc import Callable
from dataclasses import dataclass
from random import Random
from typing import Literal

from app.theory.chords import QUALITY_OFFSETS, chord
from app.theory.pitch import C_MAJOR, MAX_PITCH, MIN_PITCH

type Category = Literal["interval", "harmony", "chord", "melody"]

CHORD_ROOT_MAX = 67


@dataclass(frozen=True)
class Generated:
    play: list[list[int]]
    shown: list[int]
    choices: list[str]
    answer_length: int
    solution: list[int] | str


def _pitch(rng: Random, low: int = MIN_PITCH) -> int:
    return rng.randint(low, MAX_PITCH)


def interval(rng: Random) -> Generated:
    a, b = _pitch(rng), _pitch(rng)
    return Generated(play=[[a], [b]], shown=[a], choices=[], answer_length=1, solution=[b])


def harmony(rng: Random) -> Generated:
    a = _pitch(rng)
    b = _pitch(rng, low=a)
    return Generated(play=[[a, b]], shown=[a], choices=[], answer_length=1, solution=[b])


def chord_question(rng: Random) -> Generated:
    quality = rng.choice(list(QUALITY_OFFSETS))
    notes = chord(rng.randint(MIN_PITCH, CHORD_ROOT_MAX), quality)
    return Generated(
        play=[notes], shown=[], choices=list(QUALITY_OFFSETS), answer_length=0, solution=quality
    )


def melody(rng: Random) -> Generated:
    notes: list[int] = rng.choices(C_MAJOR, k=4)
    return Generated(
        play=[[n] for n in notes], shown=notes[:1], choices=[], answer_length=3, solution=notes[1:]
    )


GENERATORS: dict[Category, Callable[[Random], Generated]] = {
    "interval": interval,
    "harmony": harmony,
    "chord": chord_question,
    "melody": melody,
}

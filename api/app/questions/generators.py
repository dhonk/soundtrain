from collections.abc import Callable
from dataclasses import dataclass
from random import Random
from typing import Literal

from app.theory.chords import QUALITY_OFFSETS, chord
from app.theory.pitch import C_MAJOR, MAX_PITCH, MIN_PITCH

type Category = Literal["interval", "harmony", "chord", "melody"]


@dataclass(frozen=True)
class Generated:
    play: list[list[int]]
    shown: list[int]
    choices: list[str]
    answer_length: int
    solution: list[int] | str


def interval(rng: Random) -> Generated:
    a, b = rng.randint(MIN_PITCH, MAX_PITCH), rng.randint(MIN_PITCH, MAX_PITCH)
    return Generated(play=[[a], [b]], shown=[a], choices=[], answer_length=1, solution=[b])


def harmony(rng: Random) -> Generated:
    a = rng.randint(MIN_PITCH, MAX_PITCH)
    b = rng.randint(a, MAX_PITCH)
    return Generated(play=[[a, b]], shown=[a], choices=[], answer_length=1, solution=[b])


def chord_question(rng: Random) -> Generated:
    quality = rng.choice(list(QUALITY_OFFSETS))
    notes = chord(rng.randint(MIN_PITCH, 67), quality)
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

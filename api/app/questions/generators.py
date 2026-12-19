from collections.abc import Callable
from dataclasses import dataclass
from random import Random

from app.questions.schemas import Category
from app.theory.chords import QUALITY_LEVELS, QUALITY_OFFSETS, chord
from app.theory.keys import LEVELS, major_scale
from app.theory.pitch import MIN_PITCH


@dataclass(frozen=True)
class Generated:
    play: list[list[int]]
    shown: list[int]
    choices: list[str]
    answer_length: int
    solution: list[int] | str


def _scale(rng: Random, level: int) -> list[int]:
    return major_scale(rng.choice(LEVELS[level - 1]))


def interval(rng: Random, level: int) -> Generated:
    a, b = rng.choices(_scale(rng, level), k=2)
    return Generated(play=[[a], [b]], shown=[a], choices=[], answer_length=1, solution=[b])


def harmony(rng: Random, level: int) -> Generated:
    a, b = sorted(rng.choices(_scale(rng, level), k=2))
    return Generated(play=[[a, b]], shown=[a], choices=[], answer_length=1, solution=[b])


def chord_question(rng: Random, level: int) -> Generated:
    quality = rng.choice(QUALITY_LEVELS[min(level, len(QUALITY_LEVELS)) - 1])
    notes = chord(rng.randint(MIN_PITCH, 67), quality)
    return Generated(
        play=[notes], shown=[], choices=list(QUALITY_OFFSETS), answer_length=0, solution=quality
    )


def melody(rng: Random, level: int) -> Generated:
    notes = rng.choices(_scale(rng, level), k=4)
    return Generated(
        play=[[n] for n in notes], shown=notes[:1], choices=[], answer_length=3, solution=notes[1:]
    )


GENERATORS: dict[Category, Callable[[Random, int], Generated]] = {
    "interval": interval,
    "harmony": harmony,
    "chord": chord_question,
    "melody": melody,
}

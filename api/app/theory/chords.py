from typing import Literal

type Quality = Literal["maj", "min", "dim", "aug", "maj7", "7", "m7"]

# Semitone offsets from the root.
QUALITIES: dict[Quality, tuple[int, ...]] = {
    "maj": (0, 4, 7),
    "min": (0, 3, 7),
    "dim": (0, 3, 6),
    "aug": (0, 4, 8),
    "maj7": (0, 4, 7, 11),
    "7": (0, 4, 7, 10),
    "m7": (0, 3, 7, 10),
}


def chord(root: int, quality: Quality) -> list[int]:
    return [root + offset for offset in QUALITIES[quality]]

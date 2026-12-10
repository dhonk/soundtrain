import pytest

from app.theory.chords import QUALITY_OFFSETS, Quality, chord


def test_qualities() -> None:
    assert QUALITY_OFFSETS == {
        "maj": (0, 4, 7),
        "min": (0, 3, 7),
        "dim": (0, 3, 6),
        "aug": (0, 4, 8),
        "maj7": (0, 4, 7, 11),
        "7": (0, 4, 7, 10),
        "m7": (0, 3, 7, 10),
    }


@pytest.mark.parametrize("quality", list(QUALITY_OFFSETS))
def test_chord_is_root_plus_offsets(quality: Quality) -> None:
    assert [n - 60 for n in chord(60, quality)] == list(QUALITY_OFFSETS[quality])

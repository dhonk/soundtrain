import pytest

from app.theory.chords import QUALITIES, Quality, chord


def test_qualities() -> None:
    assert QUALITIES == {
        "maj": (0, 4, 7),
        "min": (0, 3, 7),
        "dim": (0, 3, 6),
        "aug": (0, 4, 8),
        "maj7": (0, 4, 7, 11),
        "7": (0, 4, 7, 10),
        "m7": (0, 3, 7, 10),
    }


@pytest.mark.parametrize("quality", list(QUALITIES))
@pytest.mark.parametrize("root", range(60, 68))
def test_chord_is_root_plus_offsets(root: int, quality: Quality) -> None:
    notes = chord(root, quality)

    assert notes[0] == root
    assert [n - root for n in notes] == list(QUALITIES[quality])

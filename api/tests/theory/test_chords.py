from app.theory.chords import QUALITY_OFFSETS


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

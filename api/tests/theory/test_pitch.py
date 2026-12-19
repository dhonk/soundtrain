from app.theory.pitch import MAX_PITCH, MIN_PITCH


def test_range_is_one_octave() -> None:
    assert MAX_PITCH - MIN_PITCH == 12

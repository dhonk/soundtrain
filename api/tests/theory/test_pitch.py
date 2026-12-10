from app.theory.pitch import C_MAJOR, MAX_PITCH, MIN_PITCH


def test_c_major_spans_range_ascending_with_its_pitch_classes() -> None:
    assert list(C_MAJOR) == sorted(set(C_MAJOR))
    assert (C_MAJOR[0], C_MAJOR[-1]) == (MIN_PITCH, MAX_PITCH)
    assert {p % 12 for p in C_MAJOR} == {0, 2, 4, 5, 7, 9, 11}

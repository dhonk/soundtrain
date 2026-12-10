from app.theory.pitch import C_MAJOR, MAX_PITCH, MIN_PITCH


def test_range_is_c4_to_c5() -> None:
    assert (MIN_PITCH, MAX_PITCH) == (60, 72)


def test_c_major_is_in_range_and_ascending() -> None:
    assert all(MIN_PITCH <= p <= MAX_PITCH for p in C_MAJOR)
    assert list(C_MAJOR) == sorted(set(C_MAJOR))


def test_c_major_has_only_its_pitch_classes() -> None:
    assert {p % 12 for p in C_MAJOR} == {0, 2, 4, 5, 7, 9, 11}
    assert (C_MAJOR[0], C_MAJOR[-1]) == (MIN_PITCH, MAX_PITCH)

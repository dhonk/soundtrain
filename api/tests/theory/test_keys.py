from itertools import pairwise

from app.theory.keys import LEVELS, major_scale
from app.theory.pitch import MAX_PITCH, MIN_PITCH


def test_levels_ramp_from_c_to_all_keys() -> None:
    assert LEVELS[0] == (0,)
    assert set(LEVELS[1]) == {0, 5, 7}
    assert set(LEVELS[-1]) == set(range(12))
    assert all(set(a) < set(b) for a, b in pairwise(LEVELS))


def test_major_scale() -> None:
    assert major_scale(0) == [60, 62, 64, 65, 67, 69, 71, 72]
    for key in range(12):
        scale = major_scale(key)
        assert all(MIN_PITCH <= p <= MAX_PITCH for p in scale)
        assert {(p - key) % 12 for p in scale} == {0, 2, 4, 5, 7, 9, 11}

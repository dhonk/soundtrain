from app.theory.pitch import MAX_PITCH, MIN_PITCH

_MAJOR_STEPS = (0, 2, 4, 5, 7, 9, 11)
C, D_FLAT, D, E_FLAT, E, F, G_FLAT, G, A_FLAT, A, B_FLAT, B = range(12)
_NEW_KEYS = ((C,), (F, G), (B_FLAT, D), (E_FLAT, A), (A_FLAT, E), (D_FLAT, B), (G_FLAT,))

LEVELS = tuple(sum(_NEW_KEYS[: n + 1], ()) for n in range(len(_NEW_KEYS)))


def major_scale(key: int) -> list[int]:
    """Pitches of the major scale on pitch class `key` within MIN_PITCH..MAX_PITCH."""
    return [p for p in range(MIN_PITCH, MAX_PITCH + 1) if (p - key) % 12 in _MAJOR_STEPS]

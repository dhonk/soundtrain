from app.auth.passwords import hash_password


def test_hash_is_salted() -> None:
    assert hash_password("x" * 8) != hash_password("x" * 8)

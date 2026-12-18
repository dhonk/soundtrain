from app.auth.passwords import hash_password


def test_hash_is_salted() -> None:
    assert hash_password("x" * 8) != hash_password("x" * 8)


def test_hash_is_argon2id() -> None:
    assert hash_password("x" * 8).startswith("$argon2id$")

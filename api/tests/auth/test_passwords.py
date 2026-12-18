from app.auth.passwords import hash_password


def test_hash_is_argon2id() -> None:
    assert hash_password("x" * 8).startswith("$argon2id$")

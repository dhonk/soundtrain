from app.auth.passwords import hash_password, verify_password


def test_verify_accepts_correct_password() -> None:
    assert verify_password("x" * 8, hash_password("x" * 8))


def test_verify_rejects_wrong_password() -> None:
    assert not verify_password("y" * 8, hash_password("x" * 8))


def test_hash_is_salted() -> None:
    assert hash_password("x" * 8) != hash_password("x" * 8)

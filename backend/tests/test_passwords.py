from app import passwords
from app.store import Store


def test_hash_and_check():
    stored = passwords.hash_password("correct horse")
    assert passwords.check_password("correct horse", stored)
    assert not passwords.check_password("wrong", stored)
    assert not passwords.check_password("x", None)


def test_reset_token_once():
    s = Store()
    t = passwords.new_reset_token(s, "u1", now=1000.0)
    assert passwords.use_reset_token(s, t, now=1001.0) == "u1"
    assert passwords.use_reset_token(s, t, now=1002.0) is None


def test_reset_token_expires():
    s = Store()
    t = passwords.new_reset_token(s, "u1", now=1000.0)
    assert passwords.use_reset_token(s, t, now=1000.0 + 1801) is None

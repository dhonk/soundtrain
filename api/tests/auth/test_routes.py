from typing import Any, cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlmodel import Session, select

from app.db.models import AuthSession, Friendship, OAuthAccount, Question, Round, User
from tests.conftest import sign_in

CREDS = {"username": "ann_1", "password": "x" * 8}

REGISTER = "/api/auth/register"
CHANGE = "/api/auth/password"
NEW = "y" * 8


def _engine(client: TestClient) -> Engine:
    return cast(FastAPI, client.app).state.engine


def test_register_returns_user_and_sets_cookie(client: TestClient) -> None:
    response = client.post(REGISTER, json=CREDS)

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"id", "username", "has_password"}
    assert body["has_password"] is True
    assert isinstance(body["id"], int)
    assert body["username"] == "ann_1"
    cookie = response.headers["set-cookie"].lower()
    assert "session=" in cookie
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert client.get("/api/auth/me").json() == body


def test_register_taken_username_is_409(client: TestClient) -> None:
    client.post(REGISTER, json=CREDS)

    assert client.post(REGISTER, json=CREDS).status_code == 409


@pytest.mark.parametrize(
    "creds",
    [
        {"username": "ab", "password": "x" * 8},
        {"username": "a" * 33, "password": "x" * 8},
        {"username": "Ann", "password": "x" * 8},
        {"username": "ann-1", "password": "x" * 8},
        {"username": "ann", "password": "x" * 7},
        {"username": "ann"},
    ],
)
def test_register_invalid_is_422(client: TestClient, creds: dict[str, Any]) -> None:
    assert client.post(REGISTER, json=creds).status_code == 422


def test_me_without_cookie_is_401(client: TestClient) -> None:
    assert client.get("/api/auth/me").status_code == 401


def test_me_with_invalid_cookie_is_401(client: TestClient) -> None:
    client.cookies.set("session", "bogus")

    assert client.get("/api/auth/me").status_code == 401


def test_login_returns_user_and_sets_cookie(client: TestClient) -> None:
    user = client.post(REGISTER, json=CREDS).json()
    client.cookies.clear()

    response = client.post("/api/auth/login", json=CREDS)

    assert response.status_code == 200
    assert response.json() == user
    assert client.get("/api/auth/me").json() == user


@pytest.mark.parametrize(
    "creds",
    [
        {"username": "ann_1", "password": "y" * 8},
        {"username": "nobody", "password": "x" * 8},
    ],
)
def test_login_bad_credentials_is_401(client: TestClient, creds: dict[str, str]) -> None:
    client.post(REGISTER, json=CREDS)
    client.cookies.clear()

    assert client.post("/api/auth/login", json=creds).status_code == 401


def test_login_user_without_password_is_401(client: TestClient) -> None:
    with Session(_engine(client)) as db:
        db.add(User(username=CREDS["username"], password_hash=None))
        db.commit()

    assert client.post("/api/auth/login", json=CREDS).status_code == 401


def test_logout_clears_cookie_and_session(client: TestClient) -> None:
    client.post(REGISTER, json=CREDS)
    token = client.cookies["session"]

    response = client.post("/api/auth/logout")

    assert response.status_code == 204
    assert "session" not in client.cookies
    client.cookies.set("session", token)
    assert client.get("/api/auth/me").status_code == 401


def test_logout_without_session_is_204(client: TestClient) -> None:
    assert client.post("/api/auth/logout").status_code == 204


def _two_sessions(client: TestClient) -> tuple[str, str]:
    client.post(REGISTER, json=CREDS)
    other = client.cookies["session"]
    client.post("/api/auth/login", json=CREDS)
    return other, client.cookies["session"]


def _me_status(client: TestClient, token: str) -> int:
    client.cookies.clear()
    client.cookies.set("session", token)
    return client.get("/api/auth/me").status_code


def _delete(client: TestClient, password: str) -> int:
    return client.request("DELETE", "/api/auth/me", json={"password": password}).status_code


def _sign_in_passwordless(client: TestClient) -> None:
    with Session(_engine(client)) as db:
        user = User(username=CREDS["username"], password_hash=None)
        db.add(user)
        db.commit()
        db.add(AuthSession(token="t", user_id=cast(int, user.id)))
        db.commit()
    client.cookies.set("session", "t")


def test_change_password_switches_login_and_keeps_only_current_session(
    client: TestClient,
) -> None:
    other, current = _two_sessions(client)

    response = client.post(CHANGE, json={"current": CREDS["password"], "new": NEW})

    assert response.status_code == 204
    assert _me_status(client, other) == 401
    assert _me_status(client, current) == 200
    assert client.post("/api/auth/login", json=CREDS).status_code == 401
    assert client.post("/api/auth/login", json={**CREDS, "password": NEW}).status_code == 200


def test_change_password_wrong_current_is_403(client: TestClient) -> None:
    client.post(REGISTER, json=CREDS)

    assert client.post(CHANGE, json={"current": "z" * 8, "new": NEW}).status_code == 403
    assert client.post("/api/auth/login", json=CREDS).status_code == 200


def test_change_password_short_new_is_422(client: TestClient) -> None:
    client.post(REGISTER, json=CREDS)

    body = {"current": CREDS["password"], "new": "y" * 7}
    assert client.post(CHANGE, json=body).status_code == 422


def test_account_signed_out_is_401(client: TestClient) -> None:
    assert client.post(CHANGE, json={"current": CREDS["password"], "new": NEW}).status_code == 401
    assert _delete(client, CREDS["password"]) == 401


def test_delete_removes_user_and_rows(client: TestClient) -> None:
    user_id = client.post(REGISTER, json=CREDS).json()["id"]
    with Session(_engine(client)) as db:
        db.add(OAuthAccount(user_id=user_id, provider="google", subject="s"))
        db.commit()
    client.post("/api/questions", json={"category": "interval"})
    client.post("/api/rounds", json={"category": "chord", "correct": 1, "total": 10})

    assert _delete(client, CREDS["password"]) == 204

    assert "session" not in client.cookies
    with Session(_engine(client)) as db:
        for model in (User, AuthSession, OAuthAccount, Question, Round):
            assert db.exec(select(model)).first() is None
    assert client.post(REGISTER, json=CREDS).status_code == 201


def test_delete_removes_friendships(client: TestClient) -> None:
    sign_in(client, "bob")
    client.post(REGISTER, json=CREDS)
    client.post("/api/friends", json={"username": "bob"})

    assert _delete(client, CREDS["password"]) == 204

    engine: Engine = cast(FastAPI, client.app).state.engine
    with Session(engine) as db:
        assert db.exec(select(Friendship)).first() is None


def test_delete_wrong_password_is_403(client: TestClient) -> None:
    client.post(REGISTER, json=CREDS)

    assert _delete(client, "z" * 8) == 403
    assert client.get("/api/auth/me").status_code == 200


def test_passwordless_user_sets_password_without_current(client: TestClient) -> None:
    _sign_in_passwordless(client)
    assert client.get("/api/auth/me").json()["has_password"] is False

    assert client.post(CHANGE, json={"new": NEW}).status_code == 204
    assert client.get("/api/auth/me").json()["has_password"] is True
    assert client.post("/api/auth/login", json={**CREDS, "password": NEW}).status_code == 200


def test_passwordless_user_deletes_by_username(client: TestClient) -> None:
    _sign_in_passwordless(client)

    response = client.request("DELETE", "/api/auth/me", json={"username": CREDS["username"]})

    assert response.status_code == 204
    with Session(_engine(client)) as db:
        assert db.exec(select(User)).first() is None


def test_passwordless_user_delete_wrong_username_is_403(client: TestClient) -> None:
    _sign_in_passwordless(client)

    assert client.request("DELETE", "/api/auth/me", json={"username": "bob"}).status_code == 403
    assert client.get("/api/auth/me").status_code == 200

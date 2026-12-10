from typing import Any

import pytest
from fastapi.testclient import TestClient

CREDS = {"username": "ann_1", "password": "x" * 8}

REGISTER = "/api/auth/register"


def test_register_returns_user_and_sets_cookie(client: TestClient) -> None:
    response = client.post(REGISTER, json=CREDS)

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"id", "username"}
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

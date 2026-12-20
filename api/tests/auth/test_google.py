import base64
from collections.abc import Callable
from typing import cast
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.auth import google
from app.config.settings import Settings, get_settings

SETTINGS = Settings(google_client_id="cid", google_client_secret="secret")


@pytest.fixture
def configured(client: TestClient) -> TestClient:
    cast(FastAPI, client.app).dependency_overrides[get_settings] = lambda: SETTINGS
    return client


def _login(client: TestClient, monkeypatch: pytest.MonkeyPatch, sub: str, email: str) -> None:
    def claims(*_: object) -> dict[str, str]:
        return {"sub": sub, "email": email}

    monkeypatch.setattr(google, "fetch_claims", claims)
    start = client.get("/api/auth/google", follow_redirects=False)
    state = parse_qs(urlparse(start.headers["location"]).query)["state"][0]
    response = client.get(
        "/api/auth/google/callback", params={"code": "c", "state": state}, follow_redirects=False
    )
    assert response.status_code == 302
    assert response.headers["location"] == "/"


def test_start_redirects_with_state_cookie(configured: TestClient) -> None:
    response = configured.get("/api/auth/google", follow_redirects=False)

    assert response.status_code == 302
    url = urlparse(response.headers["location"])
    assert url.netloc == "accounts.google.com"
    query = parse_qs(url.query)
    assert query["client_id"] == ["cid"]
    assert query["redirect_uri"] == ["http://localhost:5173/api/auth/google/callback"]
    assert query["scope"] == ["openid email"]
    assert configured.cookies["google_state"] == query["state"][0]
    assert "httponly" in response.headers["set-cookie"].lower()


def test_start_unconfigured_is_404(client: TestClient) -> None:
    assert client.get("/api/auth/google", follow_redirects=False).status_code == 404


def test_enabled_reflects_config(client: TestClient) -> None:
    assert client.get("/api/auth/google/enabled").json() == {"enabled": False}
    cast(FastAPI, client.app).dependency_overrides[get_settings] = lambda: SETTINGS
    assert client.get("/api/auth/google/enabled").json() == {"enabled": True}


def test_callback_without_code_redirects_home(configured: TestClient) -> None:
    params = {"error": "access_denied"}
    response = configured.get("/api/auth/google/callback", params=params, follow_redirects=False)

    assert response.status_code == 302
    assert response.headers["location"] == "/"


def test_callback_bad_state_is_400(configured: TestClient) -> None:
    configured.get("/api/auth/google", follow_redirects=False)
    params = {"code": "c", "state": "wrong"}

    assert configured.get("/api/auth/google/callback", params=params).status_code == 400


def test_callback_creates_user_then_reuses_it(
    configured: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    _login(configured, monkeypatch, "s1", "Ann.Lee@x.com")
    first = configured.get("/api/auth/me").json()
    configured.post("/api/auth/logout")
    _login(configured, monkeypatch, "s1", "Ann.Lee@x.com")

    assert first["username"] == "ann_lee"
    assert configured.get("/api/auth/me").json() == first


def test_taken_username_gets_suffix(
    configured: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    _login(configured, monkeypatch, "s1", "ann@x.com")
    _login(configured, monkeypatch, "s2", "ann@x.com")

    username = configured.get("/api/auth/me").json()["username"]
    assert username.startswith("ann")
    assert username[3:].isdigit()


def _token_reply(aud: str) -> Callable[..., httpx.Response]:
    payload = base64.urlsafe_b64encode(f'{{"aud":"{aud}","sub":"s"}}'.encode()).decode()

    def post(*_: object, **__: object) -> httpx.Response:
        return httpx.Response(200, json={"id_token": f"h.{payload.rstrip('=')}.sig"})

    return post


def test_fetch_claims_checks_aud(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(httpx, "post", _token_reply("cid"))
    assert google.fetch_claims("c", SETTINGS)["sub"] == "s"
    monkeypatch.setattr(httpx, "post", _token_reply("other"))
    with pytest.raises(HTTPException):
        google.fetch_claims("c", SETTINGS)

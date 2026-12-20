import base64
import json
import re
import secrets
from typing import Annotated, Any
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Cookie, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlmodel import Session, select

from app.auth.routes import DbSession, sign_in
from app.config.settings import Settings, get_settings
from app.db.models import OAuthAccount, User

AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"  # noqa: S105
STATE = "google_state"

router = APIRouter(prefix="/auth/google")
Config = Annotated[Settings, Depends(get_settings)]


def _redirect_uri(settings: Settings) -> str:
    return f"{settings.public_url}/api/auth/google/callback"


def _bad_request() -> HTTPException:
    return HTTPException(status.HTTP_400_BAD_REQUEST, "Google sign-in failed")


def fetch_claims(code: str, settings: Settings) -> dict[str, Any]:
    """Exchange the code over TLS with Google; OIDC Core 3.1.3.7 allows skipping the signature."""
    reply = httpx.post(
        TOKEN_URL,
        data={
            "code": code,
            "client_id": settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "redirect_uri": _redirect_uri(settings),
            "grant_type": "authorization_code",
        },
    )
    if reply.status_code != status.HTTP_200_OK:
        raise _bad_request()
    try:
        payload = reply.json()["id_token"].split(".")[1]
        claims: dict[str, Any] = json.loads(base64.urlsafe_b64decode(payload + "=" * 4))
    except KeyError, IndexError, ValueError:
        raise _bad_request() from None
    if claims.get("aud") != settings.google_client_id:
        raise _bad_request()
    return claims


def _free_username(db: Session, email: str) -> str:
    base = re.sub(r"[^a-z0-9_]", "_", email.partition("@")[0].lower())[:32].ljust(3, "_")
    name, n = base, 1
    while db.exec(select(User).where(User.username == name)).first():
        n += 1
        name = base[: 32 - len(str(n))] + str(n)
    return name


def _user_for(db: Session, claims: dict[str, Any]) -> User:
    account = db.get(OAuthAccount, ("google", claims["sub"]))
    if account:
        user = db.get(User, account.user_id)
        if user is None:
            raise RuntimeError("OAuth account has no user")
        return user
    user = User(username=_free_username(db, claims.get("email", "")))
    db.add(user)
    db.flush()
    if user.id is None:
        raise RuntimeError("User has no id")
    db.add(OAuthAccount(provider="google", subject=claims["sub"], user_id=user.id))
    return user


@router.get("")
def start(settings: Config) -> RedirectResponse:
    if not settings.google_client_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Google sign-in not configured")
    state = secrets.token_urlsafe(32)
    query = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": _redirect_uri(settings),
            "response_type": "code",
            "scope": "openid email",
            "state": state,
        }
    )
    response = RedirectResponse(f"{AUTH_URL}?{query}", status.HTTP_302_FOUND)
    response.set_cookie(STATE, state, max_age=600, httponly=True, samesite="lax")
    return response


@router.get("/callback")
def callback(
    code: str,
    settings: Config,
    db: DbSession,
    state: str | None = None,
    expected: Annotated[str | None, Cookie(alias=STATE)] = None,
) -> RedirectResponse:
    if not state or not expected or not secrets.compare_digest(state, expected):
        raise _bad_request()
    user = _user_for(db, fetch_claims(code, settings))
    response = RedirectResponse("/", status.HTTP_302_FOUND)
    sign_in(db, user, response)
    response.delete_cookie(STATE, httponly=True, samesite="lax")
    return response

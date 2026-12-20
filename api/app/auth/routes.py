import secrets
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, col, delete, select

from app.auth.passwords import hash_password, verify_password
from app.db.engine import get_session
from app.db.models import (
    AuthSession,
    Friendship,
    OAuthAccount,
    Question,
    Round,
    User,
    involves,
)

COOKIE = "session"

router = APIRouter(prefix="/auth")
DbSession = Annotated[Session, Depends(get_session)]
Token = Annotated[str | None, Cookie(alias=COOKIE)]
Password = Annotated[str, Field(min_length=8)]


class Register(BaseModel):
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-z0-9_]+$")
    password: Password


class Login(BaseModel):
    username: str
    password: str


class PasswordChange(BaseModel):
    current: str | None = None
    new: Password


class DeleteAccount(BaseModel):
    password: str | None = None
    username: str | None = None


class UserOut(BaseModel):
    id: int
    username: str


class Me(UserOut):
    has_password: bool


def current_user(db: DbSession, token: Token = None) -> User:
    auth = db.get(AuthSession, token) if token else None
    user = db.get(User, auth.user_id) if auth else None
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


def user_id(user: User) -> int:
    if user.id is None:
        raise RuntimeError("User has no id")
    return user.id


def _check_password(user: User, password: str | None) -> None:
    """Passwordless users skip the check; everyone else must send the right password."""
    if user.password_hash is not None and not verify_password(password or "", user.password_hash):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Wrong password")


def _me(user: User) -> Me:
    has_password = user.password_hash is not None
    return Me(id=user_id(user), username=user.username, has_password=has_password)


def sign_in(db: Session, user: User, response: Response) -> Me:
    user_out = _me(user)
    token = secrets.token_urlsafe(32)
    db.add(AuthSession(token=token, user_id=user_out.id))
    db.commit()
    response.set_cookie(COOKIE, token, httponly=True, samesite="lax")
    return user_out


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: Register, db: DbSession, response: Response) -> Me:
    user = User(username=body.username, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Username taken") from None
    return sign_in(db, user, response)


@router.post("/login")
def login(body: Login, db: DbSession, response: Response) -> Me:
    user = db.exec(select(User).where(User.username == body.username)).first()
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return sign_in(db, user, response)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(db: DbSession, response: Response, token: Token = None) -> None:
    auth = db.get(AuthSession, token) if token else None
    if auth:
        db.delete(auth)
        db.commit()
    response.delete_cookie(COOKIE, httponly=True, samesite="lax")


@router.post("/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(body: PasswordChange, user: CurrentUser, db: DbSession, token: Token) -> None:
    _check_password(user, body.current)
    user.password_hash = hash_password(body.new)
    db.add(user)
    owned = col(AuthSession.user_id) == user_id(user)
    db.exec(delete(AuthSession).where(owned, col(AuthSession.token) != token))
    db.commit()


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    body: DeleteAccount, user: CurrentUser, db: DbSession, response: Response
) -> None:
    if user.password_hash is None and body.username != user.username:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Wrong username")
    _check_password(user, body.password)
    for model in (AuthSession, OAuthAccount, Question, Round):
        db.exec(delete(model).where(col(model.user_id) == user_id(user)))
    db.exec(delete(Friendship).where(involves(user_id(user))))
    db.delete(user)
    db.commit()
    response.delete_cookie(COOKIE, httponly=True, samesite="lax")


@router.get("/me")
def me(user: CurrentUser) -> Me:
    return _me(user)

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import and_, case, or_
from sqlmodel import Session, col, select

from app.auth.routes import CurrentUser, DbSession, UserOut, user_id
from app.db.models import Friendship, User, involves

router = APIRouter(prefix="/friends")


class FriendRequest(BaseModel):
    username: str


class FriendsOut(BaseModel):
    friends: list[UserOut] = []
    incoming: list[UserOut] = []
    outgoing: list[UserOut] = []


def _find(db: Session, me: int, other: int) -> Friendship | None:
    requester, addressee = col(Friendship.requester_id), col(Friendship.addressee_id)
    pair = or_(and_(requester == me, addressee == other), and_(requester == other, addressee == me))
    return db.exec(select(Friendship).where(pair)).first()


@router.get("")
def list_friends(user: CurrentUser, db: DbSession) -> FriendsOut:
    me = user_id(user)
    other = case(
        (col(Friendship.requester_id) == me, Friendship.addressee_id),
        else_=Friendship.requester_id,
    )
    rows = db.exec(
        select(Friendship, User)
        .join(User, col(User.id) == other)
        .where(involves(me))
        .order_by(col(User.username))
    )
    out = FriendsOut()
    for friendship, friend in rows:
        if friendship.accepted:
            bucket = out.friends
        else:
            bucket = out.outgoing if friendship.requester_id == me else out.incoming
        bucket.append(UserOut.model_validate(friend, from_attributes=True))
    return out


@router.post("", status_code=status.HTTP_201_CREATED)
def request_friend(body: FriendRequest, user: CurrentUser, db: DbSession) -> UserOut:
    """Send a request, or accept theirs if they already asked."""
    me = user_id(user)
    other = db.exec(select(User).where(User.username == body.username)).first()
    if other is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Unknown user")
    if user_id(other) == me:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot befriend yourself")
    friendship = _find(db, me, user_id(other))
    if friendship is None:
        friendship = Friendship(requester_id=me, addressee_id=user_id(other))
    elif friendship.accepted or friendship.requester_id == me:
        raise HTTPException(status.HTTP_409_CONFLICT, "Already friends or requested")
    else:
        friendship.accepted = True
    db.add(friendship)
    db.commit()
    return UserOut.model_validate(other, from_attributes=True)


@router.post("/{other_id}/accept", status_code=status.HTTP_204_NO_CONTENT)
def accept_friend(other_id: int, user: CurrentUser, db: DbSession) -> None:
    friendship = _find(db, user_id(user), other_id)
    if friendship is None or friendship.accepted or friendship.requester_id != other_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No such friend request")
    friendship.accepted = True
    db.commit()


@router.delete("/{other_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_friend(other_id: int, user: CurrentUser, db: DbSession) -> None:
    """Unfriend, decline an incoming request or cancel an outgoing one."""
    friendship = _find(db, user_id(user), other_id)
    if friendship is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No such friend request")
    db.delete(friendship)
    db.commit()

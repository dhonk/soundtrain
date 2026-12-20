import pytest
from fastapi.testclient import TestClient

from tests.conftest import sign_in

FRIENDS = "/api/friends"


def _login(client: TestClient, username: str) -> None:
    body = {"username": username, "password": "x" * 8}
    assert client.post("/api/auth/login", json=body).status_code == 200


def _users(client: TestClient) -> dict[str, int]:
    """Register ann and bob, end signed in as ann; return their ids."""
    return {"bob": sign_in(client, "bob"), "ann": sign_in(client, "ann")}


def _request(client: TestClient, username: str) -> int:
    return client.post(FRIENDS, json={"username": username}).status_code


def _befriend(client: TestClient) -> dict[str, int]:
    ids = _users(client)
    _request(client, "bob")
    _login(client, "bob")
    assert client.post(f"{FRIENDS}/{ids['ann']}/accept").status_code == 204
    return ids


def test_request_shows_as_outgoing_and_incoming(client: TestClient) -> None:
    ids = _users(client)

    assert _request(client, "bob") == 201

    assert client.get(FRIENDS).json() == {
        "friends": [],
        "incoming": [],
        "outgoing": [{"id": ids["bob"], "username": "bob"}],
    }
    _login(client, "bob")
    assert client.get(FRIENDS).json()["incoming"] == [{"id": ids["ann"], "username": "ann"}]


@pytest.mark.parametrize(("username", "code"), [("nobody", 404), ("ann", 400)])
def test_request_invalid_target(client: TestClient, username: str, code: int) -> None:
    _users(client)

    assert _request(client, username) == code


def test_request_existing_is_409(client: TestClient) -> None:
    ids = _users(client)
    _request(client, "bob")

    assert _request(client, "bob") == 409
    _login(client, "bob")
    client.post(f"{FRIENDS}/{ids['ann']}/accept")
    assert _request(client, "ann") == 409


def test_request_back_accepts_pending(client: TestClient) -> None:
    ids = _users(client)
    _request(client, "bob")
    _login(client, "bob")

    assert _request(client, "ann") == 201

    assert client.get(FRIENDS).json() == {
        "friends": [{"id": ids["ann"], "username": "ann"}],
        "incoming": [],
        "outgoing": [],
    }


def test_accept_makes_friends(client: TestClient) -> None:
    ids = _befriend(client)

    assert client.get(FRIENDS).json()["friends"] == [{"id": ids["ann"], "username": "ann"}]


def test_accept_own_outgoing_is_404(client: TestClient) -> None:
    ids = _users(client)
    _request(client, "bob")

    assert client.post(f"{FRIENDS}/{ids['bob']}/accept").status_code == 404


def test_delete_removes_friendship(client: TestClient) -> None:
    ids = _befriend(client)

    assert client.delete(f"{FRIENDS}/{ids['ann']}").status_code == 204

    assert client.get(FRIENDS).json() == {"friends": [], "incoming": [], "outgoing": []}
    assert client.delete(f"{FRIENDS}/{ids['ann']}").status_code == 404

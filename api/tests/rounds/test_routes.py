from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from tests.conftest import sign_in

ROUNDS = "/api/rounds"


def _save(client: TestClient, correct: int = 7, total: int = 10) -> int:
    body = {"category": "chord", "correct": correct, "total": total}
    response = client.post(ROUNDS, json=body)
    assert response.status_code == 201
    return response.json()["id"]


def test_signed_out_is_401(client: TestClient) -> None:
    body = {"category": "chord", "correct": 1, "total": 10}
    assert client.post(ROUNDS, json=body).status_code == 401
    assert client.get(ROUNDS).status_code == 401


def test_create_returns_round(client: TestClient) -> None:
    sign_in(client)
    response = client.post(ROUNDS, json={"category": "melody", "correct": 7, "total": 10})

    assert response.status_code == 201
    data = response.json()
    assert set(data) == {"id", "category", "correct", "total", "finished_at"}
    assert (data["category"], data["correct"], data["total"]) == ("melody", 7, 10)
    finished = datetime.fromisoformat(data["finished_at"])
    assert abs(datetime.now(UTC) - finished) < timedelta(minutes=1)


@pytest.mark.parametrize(
    "body",
    [
        {"category": "rhythm", "correct": 1, "total": 10},
        {"category": "chord", "correct": 0, "total": 0},
        {"category": "chord", "correct": 0, "total": 51},
        {"category": "chord", "correct": -1, "total": 10},
        {"category": "chord", "correct": 11, "total": 10},
    ],
)
def test_invalid_round_is_422(client: TestClient, body: dict[str, object]) -> None:
    sign_in(client)
    assert client.post(ROUNDS, json=body).status_code == 422


def test_list_is_newest_first_and_limited(client: TestClient) -> None:
    sign_in(client)
    ids = [_save(client, correct=i % 10) for i in range(22)]

    response = client.get(ROUNDS)

    assert response.status_code == 200
    assert [r["id"] for r in response.json()] == ids[::-1][:20]


def test_list_shows_only_own_rounds(client: TestClient) -> None:
    sign_in(client)
    _save(client)
    sign_in(client, "bob")
    own = _save(client)

    assert [r["id"] for r in client.get(ROUNDS).json()] == [own]

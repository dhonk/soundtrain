from fastapi.testclient import TestClient

from tests.conftest import sign_in

LEADERBOARD = "/api/leaderboard"


def _answer(client: TestClient, category: str, guess: list[int] | None = None) -> bool:
    """Answer a new question with `guess`, or the first choice if none given."""
    question = client.post("/api/questions", json={"category": category}).json()
    body = {"guess": question["choices"][0] if guess is None else guess}
    return client.post(f"/api/questions/{question['id']}/answer", json=body).json()["correct"]


def _answer_correctly(client: TestClient, times: int) -> None:
    while times:
        times -= _answer(client, "chord")


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.get(LEADERBOARD).status_code == 401


def test_sorted_by_correct_descending(client: TestClient) -> None:
    sign_in(client)
    _answer_correctly(client, 1)
    sign_in(client, "bob")
    _answer_correctly(client, 2)

    response = client.get(LEADERBOARD)

    assert response.status_code == 200
    entries = response.json()
    assert [e["username"] for e in entries] == ["bob", "ann"]
    assert entries[0]["correct"] > entries[1]["correct"] > 0


def test_zero_correct_users_omitted(client: TestClient) -> None:
    sign_in(client)
    assert not _answer(client, "interval", [-1])
    sign_in(client, "bob")
    _answer_correctly(client, 1)

    assert [e["username"] for e in client.get(LEADERBOARD).json()] == ["bob"]

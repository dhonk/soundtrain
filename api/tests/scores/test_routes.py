from fastapi.testclient import TestClient

from tests.conftest import sign_in

SCORES = "/api/scores"
CATEGORIES = ["interval", "harmony", "chord", "melody"]


def _answer_chord(client: TestClient) -> None:
    question_id = client.post("/api/questions", json={"category": "chord"}).json()["id"]
    assert client.post(f"/api/questions/{question_id}/answer", json={"guess": "maj"}).is_success


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.get(SCORES).status_code == 401


def test_unplayed_scores_are_zero(client: TestClient) -> None:
    sign_in(client)
    response = client.get(SCORES)

    assert response.status_code == 200
    zero = {"attempts": 0, "correct": 0, "streak": 0, "best_streak": 0}
    assert {s.pop("category"): s for s in response.json()} == dict.fromkeys(CATEGORIES, zero)


def test_scores_count_only_own_answers(client: TestClient) -> None:
    sign_in(client)
    _answer_chord(client)
    _answer_chord(client)
    sign_in(client, "bob")
    _answer_chord(client)

    scores = {s["category"]: s for s in client.get(SCORES).json()}

    assert scores["chord"]["attempts"] == 1

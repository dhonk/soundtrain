from fastapi.testclient import TestClient

SCORES = "/api/scores"
CATEGORIES = ["interval", "harmony", "chord", "melody"]


def _sign_in(client: TestClient, username: str) -> None:
    response = client.post("/api/auth/register", json={"username": username, "password": "x" * 8})
    assert response.status_code == 201


def _answer_chord(client: TestClient) -> None:
    question_id = client.post("/api/questions", json={"category": "chord"}).json()["id"]
    assert client.post(f"/api/questions/{question_id}/answer", json={"guess": "maj"}).is_success


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.get(SCORES).status_code == 401


def test_unplayed_scores_are_zero(client: TestClient) -> None:
    _sign_in(client, "ann")
    response = client.get(SCORES)

    assert response.status_code == 200
    zero = {"attempts": 0, "correct": 0, "streak": 0, "best_streak": 0}
    assert response.json() == [{"category": c, **zero} for c in CATEGORIES]


def test_scores_count_only_own_answers(client: TestClient) -> None:
    _sign_in(client, "ann")
    _answer_chord(client)
    _answer_chord(client)
    _sign_in(client, "bob")
    _answer_chord(client)

    scores = {s["category"]: s for s in client.get(SCORES).json()}

    assert scores["chord"]["attempts"] == 1
    assert 0 <= scores["chord"]["correct"] <= 1
    assert scores["interval"]["attempts"] == 0

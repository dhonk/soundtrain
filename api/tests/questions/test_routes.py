from typing import Any, cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlmodel import Session

from app.db.models import Question
from app.theory.keys import LEVELS
from tests.conftest import sign_in

QUESTIONS = "/api/questions"
CATEGORIES = ["interval", "harmony", "chord", "melody"]


def _create(client: TestClient, category: str = "interval") -> dict[str, Any]:
    response = client.post(QUESTIONS, json={"category": category})
    assert response.status_code == 201
    return response.json()


def _solution(client: TestClient, question_id: int) -> list[int] | str:
    engine: Engine = cast(FastAPI, client.app).state.engine
    with Session(engine) as db:
        question = db.get(Question, question_id)
        assert question is not None
        return question.solution


def _answer(client: TestClient, question_id: int, guess: list[int] | str) -> tuple[int, Any]:
    response = client.post(f"{QUESTIONS}/{question_id}/answer", json={"guess": guess})
    return response.status_code, response.json()


def _wrong(solution: list[int] | str) -> list[int] | str:
    if isinstance(solution, str):
        return "min" if solution == "maj" else "maj"
    return [n + 1 for n in solution]


@pytest.fixture
def user(client: TestClient) -> TestClient:
    sign_in(client)
    return client


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.post(QUESTIONS, json={"category": "chord"}).status_code == 401
    assert _answer(client, 1, "maj")[0] == 401


@pytest.mark.parametrize("category", CATEGORIES)
def test_create_returns_question_without_solution(user: TestClient, category: str) -> None:
    body = _create(user, category)

    assert set(body) == {"id", "category", "play", "shown", "choices", "answer_length", "level"}
    assert body["category"] == category


@pytest.mark.parametrize("right", [True, False])
@pytest.mark.parametrize("category", CATEGORIES)
def test_answer(user: TestClient, category: str, right: bool) -> None:
    question_id = _create(user, category)["id"]
    solution = _solution(user, question_id)

    code, body = _answer(user, question_id, solution if right else _wrong(solution))

    assert code == 200
    assert body["correct"] is right
    assert body["solution"] == solution


@pytest.mark.parametrize(
    ("category", "guess"),
    [
        ("interval", [60, 62]),
        ("chord", [60]),
        ("melody", "maj"),
        ("chord", "nope"),
    ],
)
def test_malformed_guess_is_422_and_keeps_question(
    user: TestClient, category: str, guess: list[int] | str
) -> None:
    question_id = _create(user, category)["id"]

    assert _answer(user, question_id, guess)[0] == 422
    assert _answer(user, question_id, _solution(user, question_id))[0] == 200


def test_answer_other_users_question_is_404(user: TestClient) -> None:
    question_id = _create(user)["id"]
    sign_in(user, "bob")

    assert _answer(user, question_id, [60])[0] == 404
    assert _answer(user, 999, [60])[0] == 404


def test_answer_twice_is_409(user: TestClient) -> None:
    question_id = _create(user)["id"]
    _answer(user, question_id, [60])

    assert _answer(user, question_id, [60])[0] == 409


def test_score_counts_answers_in_category(user: TestClient) -> None:
    _answer(user, _create(user, "chord")["id"], "maj")
    score: dict[str, Any] = {}
    for right in [False, True, True]:
        question_id = _create(user)["id"]
        solution = _solution(user, question_id)
        score = _answer(user, question_id, solution if right else _wrong(solution))[1]["score"]

    assert score == {
        "category": "interval",
        "attempts": 3,
        "correct": 2,
        "streak": 2,
        "best_streak": 2,
    }


def _play(client: TestClient, category: str, right: bool) -> int:
    """Answer a new question; return the level it was asked at."""
    question = _create(client, category)
    solution = _solution(client, question["id"])
    _answer(client, question["id"], solution if right else _wrong(solution))
    return question["level"]


def test_level_rises_per_correct_answer_and_caps(user: TestClient) -> None:
    levels = [_play(user, "melody", right) for right in [False, True, False, True]]

    assert levels == [1, 1, 2, 2]
    assert _create(user, "melody")["level"] == 3
    for _ in range(len(LEVELS)):
        _play(user, "melody", True)
    assert _create(user, "melody")["level"] == len(LEVELS)


def test_level_is_per_category_and_user(user: TestClient) -> None:
    _play(user, "interval", True)

    assert _create(user, "interval")["level"] == 2
    assert _create(user, "chord")["level"] == 1
    sign_in(user, "bob")
    assert _create(user, "interval")["level"] == 1

from typing import Any, cast

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlmodel import Session

from app.db.models import Question

QUESTIONS = "/api/questions"
CATEGORIES = ["interval", "harmony", "chord", "melody"]


def _sign_in(client: TestClient, username: str = "ann") -> None:
    response = client.post("/api/auth/register", json={"username": username, "password": "x" * 8})
    assert response.status_code == 201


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
    return "nope" if isinstance(solution, str) else []


@pytest.fixture
def user(client: TestClient) -> TestClient:
    _sign_in(client)
    return client


def test_signed_out_is_401(client: TestClient) -> None:
    assert client.post(QUESTIONS, json={"category": "chord"}).status_code == 401
    assert _answer(client, 1, "maj")[0] == 401


@pytest.mark.parametrize("category", CATEGORIES)
def test_create_returns_question_without_solution(user: TestClient, category: str) -> None:
    body = _create(user, category)

    assert set(body) == {"id", "category", "play", "shown", "choices", "answer_length"}
    assert body["category"] == category
    assert all(isinstance(n, int) for group in body["play"] for n in group)
    assert (body["answer_length"] == 0) == (category == "chord")
    assert bool(body["choices"]) == (category == "chord")


def test_create_unknown_category_is_422(user: TestClient) -> None:
    assert user.post(QUESTIONS, json={"category": "rhythm"}).status_code == 422


@pytest.mark.parametrize("category", CATEGORIES)
def test_answer_right(user: TestClient, category: str) -> None:
    question_id = _create(user, category)["id"]
    solution = _solution(user, question_id)

    code, body = _answer(user, question_id, solution)

    assert code == 200
    assert body["correct"] is True
    assert body["solution"] == solution


@pytest.mark.parametrize("category", CATEGORIES)
def test_answer_wrong(user: TestClient, category: str) -> None:
    question_id = _create(user, category)["id"]
    solution = _solution(user, question_id)

    code, body = _answer(user, question_id, _wrong(solution))

    assert code == 200
    assert body["correct"] is False
    assert body["solution"] == solution


def test_answer_other_users_question_is_404(user: TestClient) -> None:
    question_id = _create(user)["id"]
    _sign_in(user, "bob")

    assert _answer(user, question_id, [60])[0] == 404
    assert _answer(user, 999, [60])[0] == 404


def test_answer_twice_is_409(user: TestClient) -> None:
    question_id = _create(user)["id"]
    _answer(user, question_id, [60])

    assert _answer(user, question_id, [60])[0] == 409


def test_score_counts_answers_in_category(user: TestClient) -> None:
    _answer(user, _create(user, "chord")["id"], "x")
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

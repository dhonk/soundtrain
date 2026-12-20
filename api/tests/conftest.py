from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config.settings import Settings
from app.main import create_app


@pytest.fixture
def client(tmp_path: Path) -> Iterator[TestClient]:
    settings = Settings(database_url=f"sqlite:///{tmp_path / 'test.db'}")
    with TestClient(create_app(settings)) as client:
        yield client


def sign_in(client: TestClient, username: str = "ann") -> int:
    response = client.post("/api/auth/register", json={"username": username, "password": "x" * 8})
    assert response.status_code == 201
    return response.json()["id"]

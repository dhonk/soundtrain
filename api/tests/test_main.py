from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect

from app.config.settings import Settings
from app.main import create_app

INDEX_HTML = "<!doctype html><title>soundtrain</title>"


@pytest.fixture
def static_dir(tmp_path: Path) -> Path:
    (tmp_path / "index.html").write_text(INDEX_HTML)
    (tmp_path / "app.js").write_text("console.log('hi');")
    return tmp_path


@pytest.fixture
def client(static_dir: Path) -> TestClient:
    return TestClient(create_app(Settings(static_dir=static_dir)))


def test_root_serves_index(client: TestClient) -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.text == INDEX_HTML


def test_serves_static_file(client: TestClient) -> None:
    response = client.get("/app.js")

    assert response.status_code == 200
    assert "console.log" in response.text


def test_unknown_path_falls_back_to_index(client: TestClient) -> None:
    response = client.get("/some/route")

    assert response.status_code == 200
    assert response.text == INDEX_HTML


def test_api_routes_win_over_static(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize("path", ["/api/nope", "/api"])
def test_unknown_api_path_is_json_404(client: TestClient, path: str) -> None:
    response = client.get(path)

    assert response.status_code == 404
    assert response.headers["content-type"] == "application/json"


def test_no_static_dir_mounts_nothing() -> None:
    client = TestClient(create_app(Settings(static_dir=None)))

    assert client.get("/").status_code == 404


def test_lifespan_creates_tables(tmp_path: Path) -> None:
    app = create_app(Settings(database_url=f"sqlite:///{tmp_path / 'test.db'}"))

    with TestClient(app):
        tables = inspect(app.state.engine).get_table_names()

    assert {"user", "authsession"} <= set(tables)


def test_missing_static_dir_mounts_nothing(tmp_path: Path) -> None:
    client = TestClient(create_app(Settings(static_dir=tmp_path / "missing")))

    assert client.get("/").status_code == 404

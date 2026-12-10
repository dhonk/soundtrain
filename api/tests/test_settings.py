from collections.abc import Iterator
from dataclasses import FrozenInstanceError
from pathlib import Path

import pytest

from app.settings import Settings, get_settings

DB_ENV = "SOUNDTRAIN_DATABASE_URL"
STATIC_ENV = "SOUNDTRAIN_STATIC_DIR"


@pytest.fixture(autouse=True)
def _clear_cache() -> Iterator[None]:
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv(DB_ENV, raising=False)
    monkeypatch.delenv(STATIC_ENV, raising=False)

    settings = get_settings()

    assert settings.database_url == "sqlite:///./soundtrain.db"
    assert settings.static_dir is None


def test_env_overrides(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setenv(DB_ENV, "sqlite:////data/test.db")
    monkeypatch.setenv(STATIC_ENV, str(tmp_path))

    settings = get_settings()

    assert settings.database_url == "sqlite:////data/test.db"
    assert settings.static_dir == tmp_path


def test_empty_static_dir_is_none(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(STATIC_ENV, "")

    assert get_settings().static_dir is None


def test_get_settings_is_cached(monkeypatch: pytest.MonkeyPatch) -> None:
    first = get_settings()
    monkeypatch.setenv(DB_ENV, "sqlite:///./other.db")

    assert get_settings() is first


def test_settings_is_frozen() -> None:
    settings = Settings()

    with pytest.raises(FrozenInstanceError):
        settings.database_url = "x"  # type: ignore[misc]

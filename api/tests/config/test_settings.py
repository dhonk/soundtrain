from collections.abc import Iterator

import pytest
from pydantic import ValidationError

from app.config.settings import Settings, get_settings

DB_ENV = "SOUNDTRAIN_DATABASE_URL"
DEFAULT_DB = "sqlite:///./soundtrain.db"


@pytest.fixture(autouse=True)
def _clear_cache() -> Iterator[None]:
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv(DB_ENV, raising=False)

    assert get_settings().database_url == DEFAULT_DB


def test_env_overrides(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(DB_ENV, "sqlite:////data/test.db")

    assert get_settings().database_url == "sqlite:////data/test.db"


def test_empty_env_uses_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(DB_ENV, "")

    assert get_settings().database_url == DEFAULT_DB


def test_get_settings_is_cached(monkeypatch: pytest.MonkeyPatch) -> None:
    first = get_settings()
    monkeypatch.setenv(DB_ENV, "sqlite:///./other.db")

    assert get_settings() is first


def test_settings_is_frozen() -> None:
    settings = Settings()

    with pytest.raises(ValidationError):
        settings.database_url = "x"  # type: ignore[misc]

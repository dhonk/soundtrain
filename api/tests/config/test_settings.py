from collections.abc import Iterator

import pytest

from app.config.settings import get_settings

DB_ENV = "SOUNDTRAIN_DATABASE_URL"


@pytest.fixture(autouse=True)
def _clear_cache() -> Iterator[None]:
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_env_overrides(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(DB_ENV, "sqlite:////data/test.db")

    assert get_settings().database_url == "sqlite:////data/test.db"

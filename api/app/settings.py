import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

DEFAULT_DATABASE_URL = "sqlite:///./soundtrain.db"


@dataclass(frozen=True, slots=True)
class Settings:
    database_url: str = DEFAULT_DATABASE_URL
    static_dir: Path | None = None


def _optional_path(value: str | None) -> Path | None:
    return Path(value) if value else None


@lru_cache
def get_settings() -> Settings:
    """Read settings from env vars once; override in FastAPI via dependency_overrides."""
    return Settings(
        database_url=os.environ.get("SOUNDTRAIN_DATABASE_URL", DEFAULT_DATABASE_URL),
        static_dir=_optional_path(os.environ.get("SOUNDTRAIN_STATIC_DIR")),
    )

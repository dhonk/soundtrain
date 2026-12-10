from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Read from SOUNDTRAIN_* env vars; no env_file, config is injected at runtime."""

    model_config = SettingsConfigDict(env_prefix="SOUNDTRAIN_", frozen=True, env_ignore_empty=True)

    database_url: str = "sqlite:///./soundtrain.db"
    static_dir: Path | None = None


@lru_cache
def get_settings() -> Settings:
    """Cached; override in FastAPI via dependency_overrides."""
    return Settings()

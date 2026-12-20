from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Read from SOUNDTRAIN_* env vars; no env_file, config is injected at runtime."""

    model_config = SettingsConfigDict(env_prefix="SOUNDTRAIN_", frozen=True)

    database_url: str = "sqlite:///./soundtrain.db"
    google_client_id: str = ""
    google_client_secret: str = ""
    public_url: str = "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    """Cached; override in FastAPI via dependency_overrides."""
    return Settings()

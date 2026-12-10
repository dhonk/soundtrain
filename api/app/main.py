from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import APIRouter, FastAPI, Request
from fastapi.exception_handlers import http_exception_handler
from sqlmodel import SQLModel
from starlette.exceptions import HTTPException
from starlette.responses import FileResponse, Response
from starlette.staticfiles import StaticFiles
from starlette.status import HTTP_404_NOT_FOUND

from app.config.settings import Settings, get_settings
from app.db.engine import make_engine

api_router = APIRouter(prefix="/api")


@api_router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def _mount_spa(app: FastAPI, static_dir: Path | None) -> None:
    if static_dir is None or not static_dir.is_dir():
        return
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

    @app.exception_handler(HTTP_404_NOT_FOUND)
    async def spa_fallback(request: Request, exc: HTTPException) -> Response:
        """Unknown paths get index.html; /api paths keep the JSON 404."""
        if request.url.path.split("/")[1] == "api":
            return await http_exception_handler(request, exc)
        return FileResponse(static_dir / "index.html")


def create_app(settings: Settings) -> FastAPI:
    engine = make_engine(settings.database_url)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
        SQLModel.metadata.create_all(engine)
        yield

    app = FastAPI(title="soundtrain-api", lifespan=lifespan)
    app.state.engine = engine
    app.include_router(api_router)
    _mount_spa(app, settings.static_dir)
    return app


app = create_app(get_settings())

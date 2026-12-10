from pathlib import Path, PurePath

from fastapi import APIRouter, FastAPI
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.status import HTTP_404_NOT_FOUND
from starlette.types import Scope

from app.config.settings import Settings, get_settings

api_router = APIRouter(prefix="/api")


@api_router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


class SpaStaticFiles(StaticFiles):
    """Serves index.html for unknown paths; /api paths keep the JSON 404."""

    async def get_response(self, path: str, scope: Scope) -> Response:
        # path is OS-joined by StaticFiles, so compare parts, not "/" prefixes.
        if PurePath(path).parts[:1] == ("api",):
            raise HTTPException(status_code=HTTP_404_NOT_FOUND)
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            if exc.status_code != HTTP_404_NOT_FOUND:
                raise
            return await super().get_response("index.html", scope)


def _mount_static(app: FastAPI, static_dir: Path | None) -> None:
    if static_dir is None or not static_dir.is_dir():
        return
    app.mount("/", SpaStaticFiles(directory=static_dir, html=True), name="static")


def create_app(settings: Settings) -> FastAPI:
    app = FastAPI(title="soundtrain-api")
    app.include_router(api_router)
    _mount_static(app, settings.static_dir)
    return app


app = create_app(get_settings())

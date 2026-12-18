from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from sqlmodel import SQLModel

from app.auth.routes import router as auth_router
from app.config.settings import Settings, get_settings
from app.db.engine import make_engine
from app.questions.routes import router as questions_router
from app.scores.routes import router as scores_router

api_router = APIRouter(prefix="/api")


@api_router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def create_app(settings: Settings) -> FastAPI:
    engine = make_engine(settings.database_url)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
        SQLModel.metadata.create_all(engine)
        yield

    app = FastAPI(title="soundtrain-api", lifespan=lifespan)
    app.state.engine = engine
    app.include_router(api_router)
    app.include_router(auth_router, prefix="/api")
    app.include_router(questions_router, prefix="/api")
    app.include_router(scores_router, prefix="/api")
    return app


app = create_app(get_settings())

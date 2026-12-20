from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.auth.google import router as google_router
from app.auth.routes import router as auth_router
from app.config.settings import Settings, get_settings
from app.db.engine import make_engine
from app.db.migrate import migrate
from app.friends.routes import router as friends_router
from app.questions.routes import router as questions_router
from app.rounds.routes import router as rounds_router
from app.scores.leaderboard import router as leaderboard_router
from app.scores.routes import router as scores_router


def create_app(settings: Settings) -> FastAPI:
    engine = make_engine(settings.database_url)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
        migrate(engine)
        yield

    app = FastAPI(title="soundtrain-api", lifespan=lifespan)
    app.state.engine = engine
    app.include_router(auth_router, prefix="/api")
    app.include_router(google_router, prefix="/api")
    app.include_router(questions_router, prefix="/api")
    app.include_router(scores_router, prefix="/api")
    app.include_router(leaderboard_router, prefix="/api")
    app.include_router(rounds_router, prefix="/api")
    app.include_router(friends_router, prefix="/api")
    return app


app = create_app(get_settings())

FROM python:3.14-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/srv/api/.venv/bin:$PATH" \
    SOUNDTRAIN_DATABASE_URL=sqlite:////data/soundtrain.db

WORKDIR /srv/api

# Deps first for layer caching.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY app ./app
RUN uv sync --frozen --no-dev

RUN useradd --system --no-create-home soundtrain \
    && mkdir /data && chown soundtrain:soundtrain /data
VOLUME /data
USER soundtrain

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

FROM python:3.14-slim

COPY --from=ghcr.io/astral-sh/uv:0.12.2 /uv /usr/local/bin/uv

ENV UV_COMPILE_BYTECODE=1 \
    PATH="/srv/api/.venv/bin:$PATH" \
    SOUNDTRAIN_DATABASE_URL=sqlite:////data/soundtrain.db

WORKDIR /srv/api

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY app ./app
COPY migrations ./migrations

RUN useradd --system --no-create-home soundtrain \
    && mkdir /data && chown soundtrain:soundtrain /data
USER soundtrain

EXPOSE 8000
CMD ["fastapi", "run", "--port", "8000"]

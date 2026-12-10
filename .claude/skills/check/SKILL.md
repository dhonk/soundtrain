---
name: check
description: Run all lint, format-check, typecheck, test and build commands for app/ and api/. Use before every commit or merge.
---

Run every command for each part that exists. Skip a part that isn't scaffolded yet, and say so.

app/ (run `npm ci` first if node_modules is missing):
- `npm run lint`
- `npm run typecheck`
- `npm test -- --run`
- `npm run format:check`
- `npm run build`

api/ (run `uv sync` first if .venv is missing):
- `uv run ruff check`
- `uv run ruff format --check`
- `uv run pyright`
- `uv run pytest`

Report pass or fail for each command, with the first error of each failure. Never fix code to make checks pass inside this skill.

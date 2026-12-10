---
name: check
description: Run all lint, format-check, typecheck and test commands for app/ and api/. Use before every commit or merge.
---

Run every command for each part that exists. Skip a part that isn't scaffolded yet, and say so.

app/:
- `npm run lint`
- `npm run typecheck`
- `npm test -- --run`

api/:
- `uv run ruff check`
- `uv run ruff format --check`
- `uv run pyright`
- `uv run pytest`

Report pass or fail for each command, with the first error of each failure. Never fix code to make checks pass inside this skill.

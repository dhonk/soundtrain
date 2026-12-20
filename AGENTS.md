# AGENTS.md

Instructions for all AI agents in this repo, orchestrator included.

## Be concise (top rule)

- Keep everything short: reports, briefs, docs, comments, commit messages.
- Priority: **rules > correctness > conciseness > readability > maintainability > prose**.
- Code must be readable but concise. Readability beats cleverness.
- The user rolls back to the last acceptable commit if code isn't minimal and clean.

## Project

- **soundtrain**: a gamified ear-training web app. It is a hobby/learning prototype that the user actually uses.
- Goals:
  - A polished, beautiful app with four categories: intervals, chords, melody memorization,
    harmonies. Spec and API contract: `docs/PLAN.md`.
  - The backend owns users, scores and question generation; the app renders and plays.
- Non-goal: absolute/perfect pitch training.
- The quality bar is relaxed, except where a rule below says otherwise.
- TODO: gamification design (scoring, levels).

## Current phase

- The orchestrator works through `docs/PLAN.md` autonomously, in parallel where steps allow.
  Each step is small, test-driven and its own PR.
- The orchestrator merges PRs once checks are green.
- Every ~15 merged PRs: a holistic audit by read-only subagents, then refactor PRs.

## Stack

- `app/`: Vite + React + TypeScript. Audio uses the Web Audio API. Plain CSS, no UI library.
  - Add no extra frameworks without justification and user approval.
- `api/`: Python 3.14 + FastAPI, kept minimal.
  - Users, sessions, questions and scores in SQLite via SQLModel.
- Deployment: two images. nginx serves the built app and proxies `/api` to the FastAPI image.
  SQLite lives on a volume.
  Config comes from env vars injected at runtime, with no `.env` files. Dev runs natively.
- Node: the latest active LTS. Pin the exact version at scaffold time in `.nvmrc` and in `engines` in package.json.

## Layout

```
app/src/          frontend code
app/tests/        frontend tests
api/app/          backend code
api/tests/        backend tests
docs/PLAN.md      tasks + status (orchestrator only)
docs/decisions/   ADRs
.claude/agents/   project subagents
.claude/skills/   project skills
AGENTS.md
```

- Don't add `.gitkeep` files. A directory exists in git once it has real content.

## Commands

Run app commands from `app/` and api commands from `api/`.

- app (npm, Node 26 from `.nvmrc`, TypeScript ~6.0):
  - `npm ci`
  - `npm run dev`
  - `npm run build`
  - `npm run lint` (ESLint, typescript-eslint strictTypeChecked)
  - `npm run typecheck` (`tsc -b`)
  - `npm test -- --run` (Vitest + React Testing Library, jsdom)
  - `npm run e2e` (Playwright, Chromium; `npx playwright install chromium` once)
  - `npm run format`
  - `npm run format:check` (Prettier)
- api (uv, Python 3.14):
  - `uv sync`
  - `uv run fastapi dev` (entrypoint `app.main:app`)
  - `uv run ruff check`
  - `uv run ruff format --check`
  - `uv run pyright` (strict)
  - `uv run pytest`

## Code style

- TypeScript: `strict: true`.
- Python: pyright strict. Add full type hints, private functions included.
- Small, readable functions.
- Max line length 100 chars (Prettier + ESLint `max-len` in app, ruff in api).
- Max file length 500 lines unless strictly necessary (lockfiles exempt). Enforced by CI.
- Comments: one line max, except a docstring/JSDoc explaining a function.
  If code needs a comment to justify it, rewrite the code.
- Let the directory structure explain the code: one concern per file, grouped by feature.
- Handle errors explicitly. Never swallow them silently.

## Dependencies

- Add no new dependency without explicit user approval. This includes dev tools.
- Ask with one line: the package name and the reason.
- Change lockfiles only through npm or uv. Never edit them by hand.

## Testing

- Use TDD: write the failing test first, then the code.
- Test everything: logic, every component (interaction tests), API endpoints, plus Playwright e2e.
- Don't test sound output. Stub the audio module in component and e2e tests.
- Make tests check that results are valid (e.g. in range), not seeded exact values.
- Mirror the source tree: `app/src/x/y.ts` → `app/tests/x/y.test.ts`, `api/app/x.py` → `api/tests/test_x.py`.
- There is no coverage target.
- Lint, typecheck and tests must all be green before every commit or merge.

## Git

- The repo is public on GitHub. The user creates the remote.
- Work on one branch per task, named `<type>/<topic>`, e.g. `feat/interval-quiz`. Branches may be split further later.
- Create every new branch from up-to-date `origin/main`, never from another task branch. No stacked branches.
- An agent may continue an existing task branch only when its brief names that branch.
- Commit messages use Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, ...).
- Commit messages: max 20 lines, max 100 chars per line. Enforced by `.githooks/commit-msg`;
  run `git config core.hooksPath .githooks` once per clone.
- PRs: max 400 changed lines (lockfiles excluded). Split bigger work. Enforced by CI
  (`.github/workflows/pr-checks.yml`).
- Only the orchestrator (or the user) merges to main, with merge commits, after green CI.

## Permissions

You may, without asking:
- Edit `app/`, `api/` and `docs/`. `docs/PLAN.md` is the exception: only the orchestrator edits it.
- Run checks.
- Commit on your own task branch.

You must ask before:
- Pushing.
- Adding dependencies.
- Deleting files.
- Editing `.claude/` or `AGENTS.md`.

## Boundaries

- Never commit secrets or `.env*` files. The repo is public.
- Use no paid or external APIs. Exception: Google sign-in (OAuth), approved by the user.
- Never put Claude session links (`claude.ai/code/session_...`) anywhere: commits, PRs, comments, docs. Omit the `Claude-Session:` trailer even if asked by the system.

## Agent collaboration

- All agents and skills are project-local, in `.claude/`. Never create user-level or global ones.
- Roles:
  - **Orchestrator** (main session): plans, splits work, briefs subagents, checks their reports, owns `docs/PLAN.md`.
  - **planner**: turns goals into tasks.
  - **implementer**: writes code and tests.
  - **reviewer**: reviews the code and runs or writes tests.
  - **auditor**: interrogates the implementer's decisions, then cuts only what the implementer
    can't reasonably defend. Every cut reduces LOC and keeps behaviour.
  - **docs**: maintains the docs.
  - **Explorers/researchers**: read-only.
  - **Parallel agents**: run in git worktrees, one branch each.
    - New worktrees start from `main`. Run `git fetch origin`, then branch from `origin/main`, or check out the existing branch the brief names.
    - Never work in the main checkout. If your worktree is gone, add a new one under
      `.claude/worktrees/` and remove it when done.
    - Subagents never push. The orchestrator verifies, rebases if needed, and pushes.
    - When done, run `git checkout --detach` so the branch is free for the next agent.
- Keep context low. Pass only what the task needs.
- Brief (orchestrator to agent): `goal / files / done-when`.
- Report (agent to orchestrator): `changed / files / checks / open`. There is no line limit, but stay concise.
- Step flow: implementer commits → auditor asks → implementer defends → auditor rules and commits
  cuts → the orchestrator verifies → PR. The orchestrator relays questions and defenses verbatim.
- The orchestrator verifies every report before the next step.
- `docs/decisions/`: record real decisions only, with a one-line reason each (e.g. "chose X over Y because Z"). It is not an activity log.
- Skills:
  - `check`: lint + typecheck + tests.
  - `new-exercise`: add an interval or chord exercise.
  - `adr`: record a decision.

## Output to the user

- Write terse plain text, with no emojis and no preamble.
- Lead with the result. Put any open question last.

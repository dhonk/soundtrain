# Plan

Owned by the orchestrator. Status: `todo` / `wip` / `done`. A step is done when its PR merges.
Every step: branch from `origin/main`, failing test first, code, `check` skill green, PR ≤400 lines.

## Product

Four categories. Pitches are MIDI ints; the range is C4–C5 (60–72) unless noted.

| Category  | Plays                                  | Shown on staff | User answers                  |
|-----------|----------------------------------------|----------------|-------------------------------|
| interval  | note a, then note b                    | a              | places b on the staff         |
| harmony   | a and b together                       | a (lower)      | places b (b ≥ a)              |
| chord     | a chord (root 60–67) together          | nothing        | picks the quality             |
| melody    | 4 notes of C major, one after another  | the first note | places notes 2–4 in order     |

- Chord qualities: `maj`, `min`, `dim`, `aug`, `maj7`, `7`, `m7`.
- Notes last a quarter note at 100 bpm. Sine-like synth with a soft envelope.
- Replay is unlimited; the question never changes after it is created.
- After answering: correct/incorrect, the solution, updated score and streak.
- Must be signed in to play. Scores per category: attempts, correct, streak, best streak.
- Look: dark, calm, polished. Design tokens in CSS variables. Responsive. Keyboard accessible.

## API contract (`/api`, JSON, snake_case)

- Auth: an httpOnly `session` cookie (SameSite=Lax). Passwords: pwdlib, Argon2id.
- `POST /auth/register` `{username, password}` → 201 `User`, sets cookie. 409 if taken.
  username 3–32 chars `[a-z0-9_]`, password ≥ 8 chars, else 422.
- `POST /auth/login` → 200 `User`, sets cookie; 401 on bad credentials.
- `POST /auth/logout` → 204, clears cookie. `GET /auth/me` → 200 `User` or 401.
- `POST /auth/password` `{current?, new}` → 204, ends other sessions. 403 wrong password; 422.
  `current` is ignored for users without a password.
- `DELETE /auth/me` `{password?, username?}` → 204, deletes the user and their data, clears cookie.
  Users without a password confirm with `username`. 403 on mismatch.
- `User`: `{id, username}`. `Me` (register, login, me): `User` + `has_password`.
- `GET /auth/google` → 302 to Google (404 if unconfigured). `GET /auth/google/callback` → signs in
  by Google `sub` (no email linking), 302 to `/`. `GET /auth/google/enabled` → `{enabled}`.
  Env: `SOUNDTRAIN_GOOGLE_CLIENT_ID`, `SOUNDTRAIN_GOOGLE_CLIENT_SECRET`, `SOUNDTRAIN_PUBLIC_URL`.
- `POST /questions` `{category}` → 201 `Question`. 401 if signed out.
- `Question`: `{id, category, play: int[][], shown: int[], choices: str[], answer_length: int}`.
  `play` is a sequence of note groups (a group sounds together). `choices` is empty except for chord.
  `answer_length` is how many notes to place (0 for chord).
- `POST /questions/{id}/answer` `{guess: int[] | str}` → 200
  `{correct: bool, solution: int[] | str, score: Score}`. 404 if not the user's; 409 if answered.
- `GET /leaderboard` → 200 `{username, correct}[]`: top 10 users by total correct answers.
  401 if signed out.
- `GET /scores` → 200 `Score[]`, one per category.
  `Score`: `{category, attempts, correct, streak, best_streak}`.
- `POST /rounds` `{category, correct, total}` → 201 `Round`. `GET /rounds` → 200 last 20, newest first.
  `Round`: `{id, category, correct, total, finished_at}` (UTC).
- `GET /friends` → 200 `{friends, incoming, outgoing}`, each `User[]`.
- `POST /friends` `{username}` → 201 `User`; accepts a pending reverse request.
  404 unknown, 400 self, 409 already friends or requested.
- `POST /friends/{id}/accept` → 204. `DELETE /friends/{id}` → 204 (remove, decline or cancel). 404.

## Layout

```
api/app/db/          engine, session dependency, table models
api/app/auth/        passwords, routes, current-user dependency
api/app/theory/      intervals, chords, scales (pure)
api/app/questions/   one generator per category, routes, schemas
api/app/scores/      routes
app/src/api/         typed fetch client
app/src/audio/       Web Audio player
app/src/music/       pitch, tempo (pure)
app/src/staff/       layout math + Staff component
app/src/ui/          shared components (Button, Card, ...)
app/src/screens/     Auth, Home, Game
app/src/games/       per-category answer inputs
app/src/styles/      tokens.css, global.css
```

## Phase 5: backend

| #    | Step                                                                     | Branch                | Status |
|------|--------------------------------------------------------------------------|-----------------------|--------|
| 5.1  | `db`: sqlmodel dep, engine from settings, session dep, `User`, `Session` | `feat/api-db`         | done   |
| 5.2  | `theory`: interval/chord/scale data + helpers (pure)                     | `feat/api-theory`     | done   |
| 5.3  | `auth`: passwords + register/login/logout/me + current-user dep          | `feat/api-auth`       | done   |
| 5.4  | `questions`: 4 generators (pure, rng injected)                           | `feat/api-generators` | done   |
| 5.5  | `questions`: `Question` table + create/answer routes                     | `feat/api-questions`  | done   |
| 5.6  | `scores`: `GET /scores`                                                  | `feat/api-scores`     | done   |

## Phase 6: app

| #    | Step                                                                | Branch               | Status |
|------|---------------------------------------------------------------------|----------------------|--------|
| 6.1  | `styles` tokens + global, `ui` Button/Card, app shell header        | `feat/app-shell`     | done   |
| 6.2  | `api` client + types for the whole contract; Vite `/api` proxy      | `feat/app-api`       | done   |
| 6.3  | `audio/player`: play `int[][]` groups (untested, stubbed elsewhere) | `feat/app-audio`     | done   |
| 6.4  | `staff/layout`: MIDI → staff step, sharp flag, ledger lines         | `feat/staff-layout`  | done   |
| 6.5  | `staff/Staff`: SVG clef, lines, shown notes                         | `feat/staff`         | done   |
| 6.6  | `staff/Staff`: editable notes (click, arrow keys, Tab)              | `feat/staff-input`   | done   |
| 6.7  | `screens/Auth`: sign in / register                                  | `feat/screen-auth`   | done   |
| 6.8  | `screens/Home`: category cards with scores                          | `feat/screen-home`   | done   |
| 6.9  | `screens/Game`: load, play/replay, submit, feedback, next           | `feat/screen-game`   | done   |
| 6.10 | `games`: staff input (interval, harmony, melody), chord choices     | `feat/games`         | done   |
| 6.11 | `App`: auth gate + screen switching                                 | `feat/app-wiring`    | done   |
| 6.12 | e2e: sign in and answer each category (API mocked via `page.route`) | `test/e2e-flows`     | done   |

## Phase 8: leaderboard

| #   | Step                                         | Branch                 | Status |
|-----|----------------------------------------------|------------------------|--------|
| 8.1 | api: `GET /leaderboard`                      | `feat/api-leaderboard` | done   |
| 8.2 | app: leaderboard card on Home                | `feat/app-leaderboard` | done   |

## Phase 7: containers

nginx serves `app/dist` and proxies `/api` to the api container; FastAPI serves only `/api`.

| #   | Step                                                                        | Branch              | Status |
|-----|-----------------------------------------------------------------------------|---------------------|--------|
| 7.0 | api: remove static serving (settings `static_dir`, mount, 404 SPA fallback) | `refactor/api-only` | done   |
| 7.1 | `api/Dockerfile`: python 3.14 slim + uv, non-root, `/data` volume           | `build/api-image`   | done   |
| 7.2 | `app/Dockerfile` + `app/nginx.conf`: build, serve SPA, proxy `/api`         | `build/app-image`   | done   |
| 7.3 | `compose.yaml`: web + api, SQLite volume, env passthrough                   | `build/compose`     | done   |
| 7.4 | CI: build both images on each PR (no publish)                               | `ci/docker-build`   | done   |

## Done

Phase 1 steps 1.1–1.2, CI (app, api, e2e), api settings, `/api` prefix.

## Later

Levels and difficulty, more chord types, hosting.

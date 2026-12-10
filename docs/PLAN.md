# Plan

Owned by the orchestrator. Status: `todo` / `wip` / `done`.

## How every step runs (TDD)

1. Branch from `origin/main`, named as in the step.
2. Red: write the failing test(s) first, in `tests/` mirroring the `src/` path.
3. Green: write the minimum code that makes them pass.
4. Refactor, then run the `check` skill until everything is green.
5. Open one PR per step, with at most 400 changed lines.

A step is done when its PR is merged.

## Phase 1: pitch quiz (app only)

Game spec:
- When a question starts, two random pitches are picked from C4–C5 (MIDI 60–72, unison allowed).
  They are fixed for every replay.
- Playback: sine waves, each note a quarter note at 100 bpm (0.6 s), first note then second.
- The first note is drawn on a treble-clef staff. The user moves the second note up or down
  (drag, or arrow keys) in semitones, within C4–C5, with no sound while it moves.
- Accidentals are sharps only.
- Check: the guess turns green or red and the correct note is shown.
  Interval names come later.
- In-memory score and streak only; they reset on reload.

| #    | Step                                                                                  | Branch                  | Status |
|------|---------------------------------------------------------------------------------------|-------------------------|--------|
| 1.1  | `music/pitch`: MIDI range consts, `pitchName` (sharps), `midiToHz`                     | `feat/music-pitch`      | todo   |
| 1.2  | `music/tempo`: `quarterNoteSeconds(bpm)`                                               | `feat/music-tempo`      | todo   |
| 1.3  | `quiz/question`: `newQuestion(rng)` → `{ first, second }`, both in range              | `feat/quiz-question`    | todo   |
| 1.4  | `quiz/state`: reducer (new, move guess ±1 clamped, check, next) + score/streak        | `feat/quiz-state`       | todo   |
| 1.5  | `staff/layout`: MIDI → staff step, sharp flag, ledger lines (treble, C4–C5)             | `feat/staff-layout`     | todo   |
| 1.6  | `audio/player`: play the note pair (not tested, per the rules)                         | `feat/audio-player`     | todo   |
| 1.7  | `components/Staff`: SVG clef, lines, first note                                        | `feat/staff-component`  | todo   |
| 1.8  | `components/Staff`: movable guess note (drag + arrow keys)                             | `feat/staff-guess`      | todo   |
| 1.9  | `components/Controls`: Play/Replay, Check, Next                                        | `feat/controls`         | todo   |
| 1.10 | `components/Feedback`: green/red result, the correct note, score/streak                | `feat/feedback`         | todo   |
| 1.11 | `App`: wire the reducer, audio (stubbed in tests) and components                       | `feat/app-wiring`       | todo   |
| 1.12 | Playwright setup + e2e for one full question                                           | `test/e2e-setup`        | todo   |

## Phase 2: CI

| #   | Step                                                          | Branch          | Status |
|-----|---------------------------------------------------------------|-----------------|--------|
| 2.1 | Workflow job: app lint, typecheck, test, format:check, build  | `ci/app-checks` | todo   |
| 2.2 | Workflow job: api ruff, pyright, pytest                       | `ci/api-checks` | todo   |
| 2.3 | Workflow job: Playwright e2e                                  | `ci/e2e`        | todo   |

## Phase 3: containers

- One image: the app build is served by FastAPI next to `/api`.
- SQLite lives on a volume.
- Config is injected as env vars at runtime; no `.env` files in the repo.
- Local dev stays native; Compose is for prod-like runs.

| #   | Step                                                                         | Branch                | Status |
|-----|------------------------------------------------------------------------------|-----------------------|--------|
| 3.1 | api settings from env vars (no deps, or ask first)                           | `feat/api-settings`   | todo   |
| 3.2 | FastAPI serves the built app; `/api` prefix for routes                       | `feat/api-static`     | todo   |
| 3.3 | Multi-stage Dockerfile (node build → python 3.14 slim + uv, non-root)        | `build/dockerfile`    | todo   |
| 3.4 | `compose.yaml`: one service, SQLite volume, env passthrough                  | `build/compose`       | todo   |
| 3.5 | CI: build the image on each PR (no publish)                                  | `ci/docker-build`     | todo   |

## Phase 4: backend data (outline; refine before starting)

- 4.1 SQLModel (approved) + engine/session dependency; tests use in-memory SQLite.
- 4.2 `Attempt` model + `POST /api/attempts` (raw attempts).
- 4.3 Vite dev proxy `/api` → `localhost:8000`.
- 4.4 Accounts with login: design the security approach with the user first.

## Later

- Interval names in the feedback.
- Chord-quality questions.
- Gamification design.
- Hosting.

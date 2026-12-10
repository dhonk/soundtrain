# soundtrain app

Vite + React + TypeScript frontend.

## Scripts

- `npm run dev`: dev server
- `npm run build`: typecheck + production build
- `npm run lint`: lint
- `npm run typecheck`: type-check only
- `npm test`: Vitest (watch); `npm test -- --run` for a single run
- `npm run format` / `npm run format:check`: Prettier

## Layout

- `src/`: production code only (type-checked by `tsconfig.app.json`).
- `tests/`: all test code, `*.test.{ts,tsx}` plus `setup.ts` (`tsconfig.test.json`).
- `src/audio/`: Web Audio API playback (tones, intervals, chords).
- `src/exercises/`: exercise logic (interval and chord-quality quizzes).
- `src/components/`: shared React UI components.

- Import src code via the `@/` alias (`@/x` = `src/x`); same-folder `./x` is fine.

Folders are created when they get their first real file.

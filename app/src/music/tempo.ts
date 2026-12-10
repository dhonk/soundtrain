export const QUIZ_BPM = 100

export function quarterNoteSeconds(bpm: number): number {
  if (!Number.isFinite(bpm) || bpm <= 0) {
    throw new RangeError(`bpm must be a positive finite number, got ${String(bpm)}`)
  }
  return 60 / bpm
}

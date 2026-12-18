export const QUIZ_BPM = 100

export function quarterNoteSeconds(bpm: number): number {
  return 60 / bpm
}

import { NOTES, pitchClass, type Midi } from '../music/pitch.ts'

// Diatonic letter index (C=0..B=6) per pitch class; a sharp sits on its natural's step.
const LETTER = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] as const
const E4_STEP = 4 * 7 + 2
const TOP_LINE = 8

/** Diatonic steps above E4 (treble bottom line = 0). */
export function staffStep(midi: Midi): number {
  const octave = Math.floor(midi / 12) - 1
  return octave * 7 + LETTER[pitchClass(midi)] - E4_STEP
}

export function isSharp(midi: Midi): boolean {
  return NOTES[pitchClass(midi)].endsWith('#')
}

/** Steps of the ledger lines the note needs, from the staff outward. */
export function ledgerLines(midi: Midi): number[] {
  const step = staffStep(midi)
  const lines: number[] = []
  for (let s = -2; s >= step; s -= 2) lines.push(s)
  for (let s = TOP_LINE + 2; s <= step; s += 2) lines.push(s)
  return lines
}

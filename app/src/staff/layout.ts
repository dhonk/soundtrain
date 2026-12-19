import { NOTES, pitchClass, type Midi } from '@/music/pitch.ts'

// Diatonic letter index (C=0..B=6) per pitch class; a sharp sits on its natural's step.
const LETTER = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] as const
const E4_STEP = 5 * 7 + 2
export const TOP_LINE = 8

/** Diatonic steps above E4 (treble bottom line = 0). */
export function staffStep(midi: Midi): number {
  return Math.floor(midi / 12) * 7 + LETTER[pitchClass(midi)] - E4_STEP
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

// SVG geometry (px), shared by the renderer and the editor.
export const STEP_PX = 6 // half a line gap
export const NOTE_GAP = 48
const FIRST_NOTE_X = 96
const BOTTOM_LINE_Y = 110

/** Centre x of the note at `index`. */
export function noteX(index: number): number {
  return FIRST_NOTE_X + index * NOTE_GAP
}

/** Centre y of a staff step. */
export function stepY(step: number): number {
  return BOTTOM_LINE_Y - step * STEP_PX
}

/** Natural note whose staff step is nearest to `y`. */
export function naturalAt(y: number): Midi {
  const step = Math.round((BOTTOM_LINE_Y - y) / STEP_PX) + E4_STEP
  const letter = ((step % 7) + 7) % 7
  return Math.floor(step / 7) * 12 + letter * 2 - Number(letter > 2) // E to F is a semitone
}

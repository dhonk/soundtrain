/** MIDI note number (integer); 60 = C4, 69 = A4. */
export type Midi = number

// Quiz range only; the functions below work for any MIDI integer.
export const MIN_PITCH: Midi = 60 // C4
export const MAX_PITCH: Midi = 72 // C5

export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type Note = (typeof NOTES)[number]
export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11

const A4: Midi = 69
const A4_HZ = 440

function isPitchClass(n: number): n is PitchClass {
  return Number.isInteger(n) && n >= 0 && n < NOTES.length
}

export function pitchClass(midi: Midi): PitchClass {
  const pc = ((midi % 12) + 12) % 12
  if (!isPitchClass(pc)) throw new RangeError(`MIDI must be an integer, got ${String(midi)}`)
  return pc
}

export function noteName(pc: PitchClass): Note {
  return NOTES[pc]
}

export function pitchName(midi: Midi): string {
  const octave = Math.floor(midi / 12) - 1
  return `${noteName(pitchClass(midi))}${String(octave)}`
}

/** Inverse of pitchName, e.g. 'C#4' -> 61. */
export function parsePitch(name: string): Midi {
  const [, note, octave] = /^([A-G]#?)(-?\d+)$/.exec(name) ?? []
  const pc = NOTES.findIndex((n) => n === note)
  if (octave === undefined || pc < 0) throw new RangeError(`Invalid pitch name: ${name}`)
  return (Number(octave) + 1) * 12 + pc
}

export function midiToHz(midi: Midi): number {
  return A4_HZ * 2 ** ((midi - A4) / 12)
}

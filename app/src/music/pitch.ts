/** MIDI note number (integer); 60 = C4, 69 = A4. */
export type Midi = number

// Quiz range only; the functions below work for any MIDI integer.
export const MIN_PITCH: Midi = 60 // C4
export const MAX_PITCH: Midi = 72 // C5

export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11

const A4: Midi = 69
const A4_HZ = 440

export function pitchClass(midi: Midi): PitchClass {
  if (!Number.isInteger(midi)) throw new RangeError(`MIDI must be an integer, got ${String(midi)}`)
  return (((midi % 12) + 12) % 12) as PitchClass
}

export function pitchName(midi: Midi): string {
  const octave = Math.floor(midi / 12) - 1
  return `${NOTES[pitchClass(midi)]}${String(octave)}`
}

export function midiToHz(midi: Midi): number {
  return A4_HZ * 2 ** ((midi - A4) / 12)
}

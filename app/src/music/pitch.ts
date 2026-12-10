/** MIDI note number; integer, 60 = C4. */
export type Midi = number

export const MIN_PITCH: Midi = 60 // C4
export const MAX_PITCH: Midi = 72 // C5

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

const A4: Midi = 69
const A4_HZ = 440

export function pitchName(midi: Midi): string {
  if (!Number.isInteger(midi)) throw new RangeError(`MIDI must be an integer, got ${String(midi)}`)
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return `${NAMES[pc] ?? ''}${String(octave)}`
}

export function midiToHz(midi: Midi): number {
  return A4_HZ * 2 ** ((midi - A4) / 12)
}

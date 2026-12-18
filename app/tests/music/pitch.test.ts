import { describe, expect, it } from 'vitest'
import { midiToHz, pitchName } from '@/music/pitch.ts'

// Full piano range, A0..C8.
const PIANO = Array.from({ length: 108 - 21 + 1 }, (_, i) => 21 + i)

describe('pitchName', () => {
  it('names known anchors', () => {
    expect(pitchName(21)).toBe('A0')
    expect(pitchName(60)).toBe('C4')
    expect(pitchName(61)).toBe('C#4')
    expect(pitchName(69)).toBe('A4')
    expect(pitchName(72)).toBe('C5')
    expect(pitchName(108)).toBe('C8')
  })

  it('gives a unique sharp-only note+octave name across the piano range', () => {
    const names = PIANO.map(pitchName)
    for (const name of names) expect(name).toMatch(/^[A-G]#?\d$/)
    expect(new Set(names).size).toBe(names.length)
  })

  it('throws a RangeError for non-integers', () => {
    expect(() => pitchName(60.5)).toThrow(RangeError)
    expect(() => pitchName(Number.NaN)).toThrow(RangeError)
  })
})

describe('midiToHz', () => {
  it('maps A4 to 440 Hz', () => {
    expect(midiToHz(69)).toBe(440)
  })

  it('rises by one equal-tempered semitone per step', () => {
    for (const midi of PIANO.slice(1)) {
      expect(midiToHz(midi) / midiToHz(midi - 1)).toBeCloseTo(2 ** (1 / 12))
    }
  })
})

import { describe, expect, it } from 'vitest'
import { MAX_PITCH, MIN_PITCH, midiToHz, pitchName } from '../../src/music/pitch.ts'

const range = Array.from({ length: MAX_PITCH - MIN_PITCH + 1 }, (_, i) => MIN_PITCH + i)

describe('pitch range', () => {
  it('spans C4 to C5', () => {
    expect(MIN_PITCH).toBe(60)
    expect(MAX_PITCH).toBe(72)
  })
})

describe('pitchName', () => {
  it('names known anchors', () => {
    expect(pitchName(60)).toBe('C4')
    expect(pitchName(61)).toBe('C#4')
    expect(pitchName(69)).toBe('A4')
    expect(pitchName(72)).toBe('C5')
  })

  it('gives a unique sharp-only name with octave for every pitch in range', () => {
    const names = range.map(pitchName)
    for (const name of names) expect(name).toMatch(/^[A-G]#?-?\d+$/)
    expect(new Set(names).size).toBe(names.length)
  })

  it('throws a RangeError for non-integers', () => {
    expect(() => pitchName(60.5)).toThrow(RangeError)
    expect(() => pitchName(Number.NaN)).toThrow(RangeError)
  })
})

describe('midiToHz', () => {
  it('maps A4 to 440 Hz and A5 to 880 Hz', () => {
    expect(midiToHz(69)).toBe(440)
    expect(midiToHz(81)).toBeCloseTo(880)
  })

  it('rises by one equal-tempered semitone per step', () => {
    for (const midi of range.slice(1)) {
      expect(midiToHz(midi) / midiToHz(midi - 1)).toBeCloseTo(2 ** (1 / 12))
    }
  })
})

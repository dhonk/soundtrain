import { describe, expect, it } from 'vitest'
import {
  MAX_PITCH,
  MIN_PITCH,
  NOTES,
  midiToHz,
  noteName,
  parsePitch,
  pitchClass,
  pitchName,
} from '../../src/music/pitch.ts'

// Full piano range, A0..C8.
const PIANO = Array.from({ length: 108 - 21 + 1 }, (_, i) => 21 + i)

describe('quiz range', () => {
  it('spans C4 to C5', () => {
    expect(MIN_PITCH).toBe(60)
    expect(MAX_PITCH).toBe(72)
  })
})

describe('NOTES', () => {
  it('has 12 unique sharp-only pitch classes starting at C', () => {
    expect(NOTES).toHaveLength(12)
    expect(new Set(NOTES).size).toBe(12)
    expect(NOTES[0]).toBe('C')
    for (const note of NOTES) expect(note).toMatch(/^[A-G]#?$/)
  })
})

describe('pitchClass / noteName', () => {
  it('maps every midi to a pitch class 0..11 that names a note', () => {
    for (const midi of PIANO) {
      const pc = pitchClass(midi)
      expect(pc).toBeGreaterThanOrEqual(0)
      expect(pc).toBeLessThan(12)
      expect(NOTES).toContain(noteName(pc))
    }
  })

  it('throws a RangeError for non-integers', () => {
    expect(() => pitchClass(60.5)).toThrow(RangeError)
    expect(() => pitchClass(Number.NaN)).toThrow(RangeError)
  })
})

describe('pitchName', () => {
  it('names known anchors', () => {
    expect(pitchName(21)).toBe('A0')
    expect(pitchName(60)).toBe('C4')
    expect(pitchName(61)).toBe('C#4')
    expect(pitchName(69)).toBe('A4')
    expect(pitchName(72)).toBe('C5')
    expect(pitchName(108)).toBe('C8')
  })

  it('gives a unique note+octave name across the piano range', () => {
    const names = PIANO.map(pitchName)
    for (const name of names) expect(name).toMatch(/^[A-G]#?\d$/)
    expect(new Set(names).size).toBe(names.length)
  })

  it('throws a RangeError for non-integers', () => {
    expect(() => pitchName(60.5)).toThrow(RangeError)
  })
})

describe('parsePitch', () => {
  it('round-trips with pitchName across the piano range', () => {
    for (const midi of PIANO) expect(parsePitch(pitchName(midi))).toBe(midi)
  })

  it('throws a RangeError for invalid names', () => {
    for (const bad of ['', 'H4', 'Db4', 'C', 'c4', 'C#']) {
      expect(() => parsePitch(bad)).toThrow(RangeError)
    }
  })
})

describe('midiToHz', () => {
  it('maps A4 to 440 Hz and octaves to doublings', () => {
    expect(midiToHz(69)).toBe(440)
    expect(midiToHz(81)).toBeCloseTo(880)
    expect(midiToHz(57)).toBeCloseTo(220)
  })

  it('rises by one equal-tempered semitone per step', () => {
    for (const midi of PIANO.slice(1)) {
      expect(midiToHz(midi) / midiToHz(midi - 1)).toBeCloseTo(2 ** (1 / 12))
    }
  })
})

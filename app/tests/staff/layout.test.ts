import { describe, expect, it } from 'vitest'
import { NOTES, pitchClass } from '@/music/pitch.ts'
import { isSharp, ledgerLines, staffStep } from '@/staff/layout.ts'

// Full piano range, A0..C8.
const PIANO = Array.from({ length: 108 - 21 + 1 }, (_, i) => 21 + i)

describe('staffStep', () => {
  it('matches anchors', () => {
    expect(staffStep(64)).toBe(0) // E4, bottom line
    expect(staffStep(60)).toBe(-2) // C4
    expect(staffStep(61)).toBe(-2) // C#4
    expect(staffStep(77)).toBe(8) // F5, top line
    expect(staffStep(81)).toBe(10) // A5
    expect(staffStep(72)).toBe(5) // C5
  })

  it('moves 7 steps per octave and never goes down', () => {
    for (const midi of PIANO) {
      expect(staffStep(midi + 12) - staffStep(midi)).toBe(7)
      const diff = staffStep(midi + 1) - staffStep(midi)
      expect([0, 1]).toContain(diff)
      expect(diff === 0).toBe(isSharp(midi + 1))
    }
  })
})

describe('isSharp', () => {
  it('flags exactly the sharp pitch classes', () => {
    for (const midi of PIANO) {
      expect(isSharp(midi)).toBe(NOTES[pitchClass(midi)].endsWith('#'))
    }
  })
})

describe('ledgerLines', () => {
  it('matches anchors', () => {
    expect(ledgerLines(60)).toEqual([-2]) // C4
    expect(ledgerLines(62)).toEqual([]) // D4
    expect(ledgerLines(64)).toEqual([]) // E4
    expect(ledgerLines(77)).toEqual([]) // F5
    expect(ledgerLines(79)).toEqual([]) // G5
    expect(ledgerLines(81)).toEqual([10]) // A5
    expect(ledgerLines(59)).toEqual([-2]) // B3
    expect(ledgerLines(57)).toEqual([-2, -4]) // A3
  })

  it('returns even off-staff steps between the staff and the note', () => {
    for (const midi of PIANO) {
      const step = staffStep(midi)
      for (const line of ledgerLines(midi)) {
        expect(Math.abs(line % 2)).toBe(0)
        expect(line < 0 || line > 8).toBe(true)
        expect(line < 0 ? line >= step : line <= step).toBe(true)
      }
      const outside = step < 0 ? -step : step - 8
      expect(ledgerLines(midi)).toHaveLength(Math.max(0, Math.floor(outside / 2)))
    }
  })
})

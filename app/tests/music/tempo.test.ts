import { describe, expect, it } from 'vitest'
import { QUIZ_BPM, quarterNoteSeconds } from '../../src/music/tempo.ts'

describe('quarterNoteSeconds', () => {
  it('returns 60 / bpm', () => {
    expect(quarterNoteSeconds(60)).toBe(1)
    expect(quarterNoteSeconds(120)).toBe(0.5)
  })

  it('returns a positive duration for the quiz tempo', () => {
    expect(quarterNoteSeconds(QUIZ_BPM)).toBeGreaterThan(0)
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'throws a RangeError for bpm %s',
    (bpm) => {
      expect(() => quarterNoteSeconds(bpm)).toThrow(RangeError)
    },
  )
})

describe('QUIZ_BPM', () => {
  it('is 100', () => {
    expect(QUIZ_BPM).toBe(100)
  })
})

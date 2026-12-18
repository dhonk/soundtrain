import { describe, expect, it } from 'vitest'
import { QUIZ_BPM, quarterNoteSeconds } from '@/music/tempo.ts'

describe('quarterNoteSeconds', () => {
  it('returns 60 / bpm at the quiz tempo of 100', () => {
    expect(QUIZ_BPM).toBe(100)
    expect(quarterNoteSeconds(QUIZ_BPM)).toBe(0.6)
  })
})

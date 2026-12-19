import type { Category, Score } from '@/api/types.ts'

/** Readable names for chord quality codes. */
export const CHORD_LABELS: Record<string, string> = {
  maj: 'Major',
  min: 'Minor',
  dim: 'Diminished',
  aug: 'Augmented',
  maj7: 'Major 7th',
  '7': 'Dominant 7th',
  m7: 'Minor 7th',
}

export const TITLES: Record<Category, string> = {
  interval: 'Intervals',
  harmony: 'Harmony',
  chord: 'Chords',
  melody: 'Melody',
}

export function accuracy(score?: Pick<Score, 'attempts' | 'correct'>): string {
  if (score === undefined || score.attempts === 0) return '—'
  return `${String(Math.round((score.correct / score.attempts) * 100))}%`
}

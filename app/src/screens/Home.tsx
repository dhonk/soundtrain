import { useEffect, useState } from 'react'
import { scores } from '@/api/client.ts'
import type { Category, Score } from '@/api/types.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import './Home.css'

const CATEGORIES: [Category, string, string][] = [
  ['interval', 'Intervals', 'Hear two notes, place the second on the staff.'],
  ['harmony', 'Harmony', 'Hear notes together, write them all down.'],
  ['chord', 'Chords', 'Name the chord quality you hear.'],
  ['melody', 'Melody', 'Hear a short tune, write it out.'],
]

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; scores: Score[] }

function accuracy(score: Score | undefined): string {
  if (score === undefined || score.attempts === 0) return '—'
  return `${String(Math.round((score.correct / score.attempts) * 100))}%`
}

export function Home({ onPlay }: { onPlay: (category: Category) => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    scores().then(
      (result) => {
        setState({ status: 'ready', scores: result })
      },
      (error: unknown) => {
        console.error(error)
        setState({ status: 'error' })
      },
    )
  }, [])

  return (
    <section className="home">
      {state.status === 'loading' && <p role="status">Loading scores…</p>}
      {state.status === 'error' && <p role="alert">Couldn't load scores.</p>}
      <div className="home__grid">
        {CATEGORIES.map(([category, title, description]) => {
          const score =
            state.status === 'ready' ? state.scores.find((s) => s.category === category) : undefined
          const stats = [
            ['Accuracy', accuracy(score)],
            ['Streak', score?.streak ?? 0],
            ['Best', score?.best_streak ?? 0],
          ] as const
          return (
            <Card key={category} className="home__card">
              <h2>{title}</h2>
              <p className="home__description">{description}</p>
              <dl className="home__stats">
                {stats.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <Button
                className="home__play"
                aria-label={`Play ${title}`}
                onClick={() => {
                  onPlay(category)
                }}
              >
                Play
              </Button>
            </Card>
          )
        })}
      </div>
    </section>
  )
}

import { useEffect, useState } from 'react'
import { scores } from '@/api/client.ts'
import type { Category, Score } from '@/api/types.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import './Home.css'

const CATEGORIES: Record<Category, { title: string; description: string }> = {
  interval: { title: 'Intervals', description: 'Hear two notes, place the second on the staff.' },
  harmony: { title: 'Harmony', description: 'Hear notes together, write them all down.' },
  chord: { title: 'Chords', description: 'Name the chord quality you hear.' },
  melody: { title: 'Melody', description: 'Hear a short tune, write it out.' },
}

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

  const list = state.status === 'ready' ? state.scores : []

  return (
    <section className="home">
      {state.status === 'loading' && <p role="status">Loading scores…</p>}
      {state.status === 'error' && <p role="alert">Couldn't load scores.</p>}
      <div className="home__grid">
        {(Object.keys(CATEGORIES) as Category[]).map((category) => {
          const { title, description } = CATEGORIES[category]
          const score = list.find((s) => s.category === category)
          return (
            <Card key={category} className="home__card">
              <article>
                <h2>{title}</h2>
                <p className="home__description">{description}</p>
                <dl className="home__stats">
                  <div>
                    <dt>Accuracy</dt>
                    <dd>{accuracy(score)}</dd>
                  </div>
                  <div>
                    <dt>Streak</dt>
                    <dd>{score?.streak ?? 0}</dd>
                  </div>
                  <div>
                    <dt>Best</dt>
                    <dd>{score?.best_streak ?? 0}</dd>
                  </div>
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
              </article>
            </Card>
          )
        })}
      </div>
    </section>
  )
}

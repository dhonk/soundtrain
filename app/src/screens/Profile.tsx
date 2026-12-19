import { useEffect, useState } from 'react'
import { scores } from '@/api/client.ts'
import type { Category, Score } from '@/api/types.ts'
import { accuracy, TITLES } from '@/games/labels.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Stats } from '@/ui/Stats.tsx'
import './Profile.css'

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; scores: Score[] }

function StatsSection({ scores }: { scores: Score[] }) {
  const sum = (key: 'attempts' | 'correct') => scores.reduce((n, s) => n + s[key], 0)
  const total = { attempts: sum('attempts'), correct: sum('correct') }
  return (
    <Card className="profile__section">
      <h3>Stats</h3>
      <Stats
        className="profile__totals"
        stats={[
          ['Answered', total.attempts],
          ['Correct', total.correct],
          ['Accuracy', accuracy(total)],
          ['Best streak', Math.max(0, ...scores.map((s) => s.best_streak))],
        ]}
      />
      <table className="profile__table">
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Answered</th>
            <th scope="col">Accuracy</th>
            <th scope="col">Best</th>
          </tr>
        </thead>
        <tbody>
          {(Object.keys(TITLES) as Category[]).map((category) => {
            const score = scores.find((s) => s.category === category)
            return (
              <tr key={category}>
                <th scope="row">{TITLES[category]}</th>
                <td>{score?.attempts ?? 0}</td>
                <td>{accuracy(score)}</td>
                <td>{score?.best_streak ?? 0}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

/** The signed-in user's page, one Card per section. */
export function Profile({ username, onBack }: { username: string; onBack: () => void }) {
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
    <section className="profile">
      <header className="profile__header">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <h2>{username}</h2>
      </header>
      {state.status === 'loading' && <p role="status">Loading scores…</p>}
      {state.status === 'error' && <p role="alert">Couldn't load scores.</p>}
      {state.status === 'ready' && <StatsSection scores={state.scores} />}
    </section>
  )
}

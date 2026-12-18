import { useEffect, useState } from 'react'
import { leaderboard, scores } from '@/api/client.ts'
import type { Category, LeaderboardEntry, Score } from '@/api/types.ts'
import { accuracy, TITLES } from '@/games/labels.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Stats } from '@/ui/Stats.tsx'
import './Home.css'

const CATEGORIES: [Category, string][] = [
  ['interval', 'Hear two notes, place the second on the staff.'],
  ['harmony', 'Hear notes together, write them all down.'],
  ['chord', 'Name the chord quality you hear.'],
  ['melody', 'Hear a short tune, write it out.'],
]

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; scores: Score[] }

export function Home({ onPlay }: { onPlay: (category: Category) => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [board, setBoard] = useState<LeaderboardEntry[] | 'error'>()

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
    leaderboard().then(setBoard, (error: unknown) => {
      console.error(error)
      setBoard('error')
    })
  }, [])

  return (
    <section className="home">
      {state.status === 'loading' && <p role="status">Loading scores…</p>}
      {state.status === 'error' && <p role="alert">Couldn't load scores.</p>}
      <div className="home__grid">
        {CATEGORIES.map(([category, description]) => {
          const title = TITLES[category]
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
              <Stats className="home__stats" stats={stats} />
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
      <Card className="home__leaderboard">
        <h2>Leaderboard</h2>
        {board === 'error' && <p role="alert">Couldn't load leaderboard.</p>}
        {Array.isArray(board) &&
          (board.length === 0 ? (
            <p className="home__description">No scores yet</p>
          ) : (
            <ol>
              {board.map(({ username, correct }, i) => (
                <li key={username}>
                  <span className="home__rank">{i + 1}</span>
                  <span className="home__name">{username}</span>
                  <span>{correct}</span>
                </li>
              ))}
            </ol>
          ))}
      </Card>
    </section>
  )
}

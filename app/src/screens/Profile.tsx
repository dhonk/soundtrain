import { useEffect, useState } from 'react'
import { rounds, scores } from '@/api/client.ts'
import type { Category, Round, Score } from '@/api/types.ts'
import { accuracy, TITLES } from '@/games/labels.ts'
import { AccountSection } from '@/screens/profile/AccountSection.tsx'
import { FriendsSection } from '@/screens/profile/FriendsSection.tsx'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Stats } from '@/ui/Stats.tsx'
import './Profile.css'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; scores: Score[]; rounds: Round[] }

const TABS = ['Stats', 'Friends', 'Account'] as const

const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' })

interface Props {
  username: string
  hasPassword: boolean
  onPasswordSet: () => void
  onBack: () => void
  onDeleted: () => void
}

export function Profile({ username, hasPassword, onPasswordSet, onBack, onDeleted }: Props) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [tab, setTab] = useState<(typeof TABS)[number]>('Stats')

  useEffect(() => {
    Promise.all([scores(), rounds()]).then(
      ([scores, rounds]) => {
        setState({ status: 'ready', scores, rounds })
      },
      (error: unknown) => {
        console.error(error)
        setState({ status: 'error' })
      },
    )
  }, [])

  const all = state.status === 'ready' ? state.scores : []
  const total = {
    attempts: all.reduce((n, s) => n + s.attempts, 0),
    correct: all.reduce((n, s) => n + s.correct, 0),
  }
  const stats = (
    <>
      {state.status === 'loading' && <p role="status">Loading scores…</p>}
      {state.status === 'error' && <p role="alert">Couldn't load scores.</p>}
      {state.status === 'ready' && (
        <Card className="profile__section">
          <h3>Stats</h3>
          <Stats
            className="profile__totals"
            stats={[
              ['Answered', total.attempts],
              ['Accuracy', accuracy(total)],
              ['Best streak', Math.max(0, ...all.map((s) => s.best_streak))],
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
                const score = all.find((s) => s.category === category)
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
      )}
      {state.status === 'ready' && (
        <Card className="profile__section">
          <h3 id="profile-rounds">Recent rounds</h3>
          {state.rounds.length === 0 ? (
            <p>No rounds yet.</p>
          ) : (
            <ul className="profile__rounds" aria-labelledby="profile-rounds">
              {state.rounds.map((round) => (
                <li key={round.id}>
                  <span>{TITLES[round.category]}</span>
                  <span>
                    {round.correct}/{round.total}
                  </span>
                  <time dateTime={round.finished_at}>
                    {when.format(new Date(round.finished_at))}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  )
  return (
    <section className="profile">
      <header className="profile__header">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <h2>{username}</h2>
      </header>
      <div role="tablist" className="profile__tabs">
        {TABS.map((name) => (
          <Button
            key={name}
            role="tab"
            id={`profile-tab-${name}`}
            variant={name === tab ? 'primary' : 'ghost'}
            aria-selected={name === tab}
            onClick={() => {
              setTab(name)
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      <div role="tabpanel" className="profile__panel" aria-labelledby={`profile-tab-${tab}`}>
        {tab === 'Stats' && stats}
        {tab === 'Friends' && <FriendsSection />}
        {tab === 'Account' && (
          <AccountSection
            hasPassword={hasPassword}
            onPasswordSet={onPasswordSet}
            onDeleted={onDeleted}
          />
        )}
      </div>
    </section>
  )
}

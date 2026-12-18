import { useEffect, useState } from 'react'
import { answer, createQuestion } from '@/api/client.ts'
import type { AnswerResult, Category, Question } from '@/api/types.ts'
import { play } from '@/audio/player.ts'
import { AnswerInput } from '@/games/AnswerInput.tsx'
import { CHORD_LABELS } from '@/games/chords.ts'
import { pitchName } from '@/music/pitch.ts'
import { Staff } from '@/staff/Staff.tsx'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import './Game.css'

const TITLES: Record<Category, string> = {
  interval: 'Intervals',
  harmony: 'Harmony',
  chord: 'Chords',
  melody: 'Melody',
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'asking'; question: Question; submitting: boolean }
  | { status: 'answered'; question: Question; result: AnswerResult }

const playQuestion = (question: Question) => {
  play(question.play).catch(console.error)
}

function Feedback({ result }: { result: AnswerResult }) {
  const { correct, solution, score } = result
  const stats = [
    ['Streak', score.streak],
    ['Best', score.best_streak],
    ['Accuracy', `${String(Math.round((score.correct / score.attempts) * 100))}%`],
  ] as const
  return (
    <div className="game__feedback">
      <p role="status" className={correct ? 'game__verdict--correct' : 'game__verdict--wrong'}>
        {correct ? 'Correct!' : 'Incorrect'}
      </p>
      {typeof solution === 'string' ? (
        <p>Solution: {CHORD_LABELS[solution] ?? solution}</p>
      ) : (
        <>
          <p>Solution: {solution.map(pitchName).join(', ')}</p>
          <Staff notes={solution} />
        </>
      )}
      <dl className="game__stats">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** One question at a time for a category: listen, answer, see feedback, next. */
export function Game({ category, onBack }: { category: Category; onBack: () => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [round, setRound] = useState(0)

  useEffect(() => {
    let cancelled = false
    createQuestion(category).then(
      (question) => {
        if (cancelled) return
        setState({ status: 'asking', question, submitting: false })
        playQuestion(question)
      },
      (error: unknown) => {
        console.error(error)
        if (!cancelled) setState({ status: 'error' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [category, round])

  const submit = (question: Question, guess: number[] | string) => {
    setState({ status: 'asking', question, submitting: true })
    answer(question.id, guess).then(
      (result) => {
        setState({ status: 'answered', question, result })
      },
      (error: unknown) => {
        console.error(error)
        setState({ status: 'error' })
      },
    )
  }

  return (
    <section className="game">
      <header className="game__header">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <h2>{TITLES[category]}</h2>
      </header>
      {state.status === 'loading' && <p role="status">Loading question…</p>}
      {state.status === 'error' && <p role="alert">Something went wrong. Try again.</p>}
      {(state.status === 'asking' || state.status === 'answered') && (
        <Card className="game__card">
          <Button
            variant="ghost"
            onClick={() => {
              playQuestion(state.question)
            }}
          >
            Replay
          </Button>
          <AnswerInput
            question={state.question}
            disabled={state.status === 'answered' || state.submitting}
            onSubmit={(guess) => {
              submit(state.question, guess)
            }}
          />
          {state.status === 'answered' && <Feedback result={state.result} />}
        </Card>
      )}
      {state.status !== 'loading' && (
        <Button
          className="game__next"
          disabled={state.status === 'asking'}
          onClick={() => {
            setState({ status: 'loading' })
            setRound((r) => r + 1)
          }}
        >
          Next
        </Button>
      )}
    </section>
  )
}

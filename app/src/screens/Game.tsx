import { useEffect, useState } from 'react'
import { answer, createQuestion, scores } from '@/api/client.ts'
import type { AnswerResult, Category, Question, Score } from '@/api/types.ts'
import { play, playFeedback } from '@/audio/player.ts'
import { AnswerInput } from '@/games/AnswerInput.tsx'
import { accuracy, CHORD_LABELS, TITLES } from '@/games/labels.ts'
import { pitchName } from '@/music/pitch.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Stats } from '@/ui/Stats.tsx'
import './Game.css'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'asking'; question: Question; submitting: boolean }
  | { status: 'answered'; question: Question; result: AnswerResult }

const playQuestion = (question: Question) => {
  play(question.play).catch(console.error)
}

const HELP = {
  chord: 'Pick the chord · Enter next',
  staff: '↑↓ move note · ←→ flat/sharp · Tab next note · Enter submit / next',
}

function Feedback({ result, onNext }: { result: AnswerResult; onNext: () => void }) {
  const { correct, solution } = result
  return (
    <div className="game__feedback">
      <p role="status" className={correct ? 'game__verdict--correct' : 'game__verdict--wrong'}>
        {correct ? 'Correct!' : 'Incorrect'}
      </p>
      <p>
        Solution:{' '}
        {typeof solution === 'string'
          ? (CHORD_LABELS[solution] ?? solution)
          : solution.map(pitchName).join(', ')}
      </p>
      <Button className="game__icon" aria-label="Next" onClick={onNext}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12h11" fill="none" stroke="currentcolor" strokeWidth="3" />
          <path d="M13 5l8 7-8 7z" fill="currentcolor" />
        </svg>
      </Button>
    </div>
  )
}

/** One question at a time for a category: listen, answer, see feedback, next. */
export function Game({ category, onBack }: { category: Category; onBack: () => void }) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [round, setRound] = useState(0)
  const [score, setScore] = useState<Score>()

  useEffect(() => {
    scores().then((all) => {
      setScore((s) => s ?? all.find((x) => x.category === category))
    }, console.error)
  }, [category])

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

  const next = () => {
    setState({ status: 'loading' })
    setRound((r) => r + 1)
  }

  useEffect(() => {
    if (state.status !== 'answered') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return
      e.preventDefault()
      next()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  })

  const submit = (question: Question, guess: number[] | string) => {
    setState({ status: 'asking', question, submitting: true })
    answer(question.id, guess).then(
      (result) => {
        setState({ status: 'answered', question, result })
        setScore(result.score)
        playFeedback(result.correct).catch(console.error)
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
        {score && (
          <Stats
            className="game__stats"
            stats={[
              ['Streak', score.streak],
              ['Best', score.best_streak],
              ['Accuracy', accuracy(score)],
            ]}
          />
        )}
      </header>
      {state.status === 'loading' && <p role="status">Loading question…</p>}
      {state.status === 'error' && <p role="alert">Something went wrong. Try again.</p>}
      {(state.status === 'asking' || state.status === 'answered') && (
        <Card className="game__card">
          <Button
            variant="ghost"
            className="game__icon"
            aria-label="Replay"
            onClick={() => {
              playQuestion(state.question)
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 6a7 7 0 1 1-6.76 8.81"
                fill="none"
                stroke="currentcolor"
                strokeWidth="3"
              />
              <path d="M7.5 6 13 2v8z" fill="currentcolor" />
            </svg>
          </Button>
          <AnswerInput
            question={state.question}
            solution={
              state.status === 'answered' && Array.isArray(state.result.solution)
                ? state.result.solution
                : []
            }
            feedback={
              state.status === 'answered' ? (
                <Feedback result={state.result} onNext={next} />
              ) : undefined
            }
            disabled={state.status === 'answered' || state.submitting}
            onSubmit={(guess) => {
              submit(state.question, guess)
            }}
          />
        </Card>
      )}
      <p className="game__help">{category === 'chord' ? HELP.chord : HELP.staff}</p>
    </section>
  )
}

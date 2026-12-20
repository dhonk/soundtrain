import { useEffect, useState } from 'react'
import { answer, createQuestion, saveRound, scores } from '@/api/client.ts'
import type { AnswerResult, Category, Question, Score } from '@/api/types.ts'
import { play, playFeedback } from '@/audio/player.ts'
import { AnswerInput } from '@/games/AnswerInput.tsx'
import { accuracy, CHORD_LABELS, TITLES } from '@/games/labels.ts'
import { pitchName } from '@/music/pitch.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Stats } from '@/ui/Stats.tsx'
import './Game.css'

const ROUND = 10

type State =
  | { status: 'loading' }
  | { status: 'done' }
  | { status: 'error' }
  | { status: 'asking'; question: Question; submitting: boolean }
  | { status: 'answered'; question: Question; result: AnswerResult }

const playQuestion = (question: Question) => {
  play(question.play).catch(console.error)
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
      <Button className="game__icon" aria-label="Next" autoFocus onClick={onNext}>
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
  const [questionNo, setQuestionNo] = useState(1)
  const [tally, setTally] = useState({ attempts: 0, correct: 0 })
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
  }, [category, questionNo])

  const next = () => {
    if (questionNo === ROUND) {
      setState({ status: 'done' })
      return
    }
    setState({ status: 'loading' })
    setQuestionNo((n) => n + 1)
  }

  const playAgain = () => {
    setState({ status: 'loading' })
    setTally({ attempts: 0, correct: 0 })
    setQuestionNo(1)
  }

  const submit = (question: Question, guess: number[] | string) => {
    setState({ status: 'asking', question, submitting: true })
    answer(question.id, guess).then(
      (result) => {
        setState({ status: 'answered', question, result })
        setScore(result.score)
        const t = { attempts: tally.attempts + 1, correct: tally.correct + Number(result.correct) }
        setTally(t)
        if (t.attempts === ROUND) {
          saveRound({ category, correct: t.correct, total: ROUND }).catch(console.error)
        }
        playFeedback(result.correct).catch(console.error)
      },
      (error: unknown) => {
        console.error(error)
        setState({ status: 'error' })
      },
    )
  }

  const wrong = state.status === 'answered' && !state.result.correct
  return (
    <section className="game">
      <header className="game__header">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <h2>{TITLES[category]}</h2>
        <Stats
          className="game__stats"
          stats={[
            ...(score
              ? ([
                  ['Streak', score.streak],
                  ['Best', score.best_streak],
                ] as const)
              : []),
            ['Level', 'question' in state ? state.question.level : '—'],
            ['Accuracy', accuracy(tally)],
            ['Round', `${String(questionNo)}/${String(ROUND)}`],
          ]}
        />
      </header>
      {state.status === 'loading' && <p role="status">Loading question…</p>}
      {state.status === 'error' && <p role="alert">Something went wrong. Try again.</p>}
      {state.status === 'done' && (
        <Card className="game__card">
          <h3>Round complete</h3>
          <p>
            {tally.correct}/{ROUND} correct
          </p>
          <Button autoFocus onClick={playAgain}>
            Play again
          </Button>
        </Card>
      )}
      {(state.status === 'asking' || state.status === 'answered') && (
        <Card className={wrong ? 'game__card game__card--wrong' : 'game__card'}>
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
      <p className="game__help">
        {category === 'chord' ? (
          'Pick the chord · Enter next'
        ) : (
          <>
            <span className="game__keys">
              ↑↓ move note · ←→ flat/sharp · Tab next note · Enter submit / next
            </span>
            <span className="game__swipe">Tap or swipe ↑↓ move note · swipe ←→ flat/sharp</span>
          </>
        )}
      </p>
    </section>
  )
}

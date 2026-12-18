import { useState, type ReactNode } from 'react'
import type { Question } from '@/api/types.ts'
import { CHORD_LABELS } from '@/games/labels.ts'
import { MAX_PITCH, MIN_PITCH } from '@/music/pitch.ts'
import { Staff } from '@/staff/Staff.tsx'
import { Button } from '@/ui/Button.tsx'
import './AnswerInput.css'

interface Props {
  question: Question
  disabled: boolean
  onSubmit: (guess: number[] | string) => void
  solution?: number[]
  feedback?: ReactNode
}

function StaffAnswer({ question, disabled, onSubmit, solution = [], feedback }: Props) {
  const start = question.shown.at(-1) ?? 60
  const [guess, setGuess] = useState(() => Array<number>(question.answer_length).fill(start))
  const [active, setActive] = useState(0)
  const shift = (by: number) => {
    const next = (m: number) => Math.min(MAX_PITCH, Math.max(MIN_PITCH, m + by))
    setGuess(guess.map((m, i) => (i === active ? next(m) : m)))
  }
  return (
    <div className="answer">
      <Staff
        notes={question.shown}
        editable={guess}
        solution={solution}
        onChange={(next) => {
          if (!disabled) setGuess(next)
        }}
        onActive={setActive}
      />
      {feedback ?? (
        <>
          {(['Flat', 'Sharp'] as const).map((name, i) => (
            <Button
              key={name}
              variant="ghost"
              aria-label={name}
              disabled={disabled}
              onClick={() => {
                shift(i ? 1 : -1)
              }}
            >
              {i ? '♯' : '♭'}
            </Button>
          ))}
          <Button
            disabled={disabled}
            onClick={() => {
              onSubmit(guess)
            }}
          >
            Submit
          </Button>
        </>
      )}
    </div>
  )
}

/** Answer controls for a question: chord choices, or editable staff notes. */
export function AnswerInput(props: Props) {
  const { question, disabled, onSubmit, feedback } = props
  if (question.category !== 'chord') return <StaffAnswer key={question.id} {...props} />
  return (
    <>
      <div className="answer">
        {question.choices.map((c) => (
          <Button
            key={c}
            disabled={disabled}
            onClick={() => {
              onSubmit(c)
            }}
          >
            {CHORD_LABELS[c] ?? c}
          </Button>
        ))}
      </div>
      {feedback}
    </>
  )
}

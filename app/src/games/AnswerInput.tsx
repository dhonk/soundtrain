import { useState, type ReactNode } from 'react'
import type { Question } from '@/api/types.ts'
import { CHORD_LABELS } from '@/games/labels.ts'
import { Staff } from '@/staff/Staff.tsx'
import { Button } from '@/ui/Button.tsx'
import './AnswerInput.css'

interface Props {
  question: Question
  disabled: boolean
  onSubmit: (guess: number[] | string) => void
  solution?: number[]
  /** Replaces Submit, or follows the chord choices, once answered. */
  feedback?: ReactNode
}

function StaffAnswer({ question, disabled, onSubmit, solution = [], feedback }: Props) {
  const start = question.shown.at(-1) ?? 60
  const [guess, setGuess] = useState(() => Array<number>(question.answer_length).fill(start))
  return (
    <div className="answer">
      <Staff
        notes={question.shown}
        editable={guess}
        solution={solution}
        onChange={(next) => {
          if (!disabled) setGuess(next)
        }}
      />
      {feedback ?? (
        <Button
          disabled={disabled}
          onClick={() => {
            onSubmit(guess)
          }}
        >
          Submit
        </Button>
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

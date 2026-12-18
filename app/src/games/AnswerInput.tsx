import { useState } from 'react'
import type { Question } from '@/api/types.ts'
import { Staff } from '@/staff/Staff.tsx'
import { Button } from '@/ui/Button.tsx'
import './AnswerInput.css'

const CHORD_LABELS: Record<string, string> = {
  maj: 'Major',
  min: 'Minor',
  dim: 'Diminished',
  aug: 'Augmented',
  maj7: 'Major 7th',
  '7': 'Dominant 7th',
  m7: 'Minor 7th',
}

interface Props {
  question: Question
  disabled: boolean
  onSubmit: (guess: number[] | string) => void
}

function StaffAnswer({ question, disabled, onSubmit }: Props) {
  const start = question.shown.at(-1) ?? 60
  const [guess, setGuess] = useState(() => Array<number>(question.answer_length).fill(start))
  return (
    <div className="answer">
      <Staff
        notes={question.shown}
        editable={guess}
        onChange={(next) => {
          if (!disabled) setGuess(next)
        }}
      />
      <Button
        disabled={disabled}
        onClick={() => {
          onSubmit(guess)
        }}
      >
        Submit
      </Button>
    </div>
  )
}

/** Answer controls for a question: chord choices, or editable staff notes. */
export function AnswerInput(props: Props) {
  const { question, disabled, onSubmit } = props
  if (question.category !== 'chord') return <StaffAnswer key={question.id} {...props} />
  return (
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
  )
}

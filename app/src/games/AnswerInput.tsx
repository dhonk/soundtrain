import { useEffect, useState, type ReactNode } from 'react'
import type { Question } from '@/api/types.ts'
import { CHORD_LABELS } from '@/games/labels.ts'
import { MAX_PITCH, MIN_PITCH, type Midi } from '@/music/pitch.ts'
import { naturalAt, staffStep, stepY } from '@/staff/layout.ts'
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

const MOVES = {
  ArrowUp: (m: Midi) => naturalAt(stepY(staffStep(m) + 1)),
  ArrowDown: (m: Midi) => naturalAt(stepY(staffStep(m) - 1)),
  ArrowLeft: (m: Midi) => m - 1,
  ArrowRight: (m: Midi) => m + 1,
}
const isMove = (key: string): key is keyof typeof MOVES => Object.hasOwn(MOVES, key)

function StaffAnswer({ question, disabled, onSubmit, solution = [], feedback }: Props) {
  const start = question.shown.at(-1) ?? 60
  const [guess, setGuess] = useState(() => Array<number>(question.answer_length).fill(start))
  const [active, setActive] = useState(0)
  const shift = (to: (m: Midi) => Midi) => {
    const next = (m: Midi) => Math.min(MAX_PITCH, Math.max(MIN_PITCH, to(m)))
    setGuess((g) => g.map((m, i) => (i === active ? next(m) : m)))
  }
  useEffect(() => {
    if (disabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') onSubmit(guess)
      else if (isMove(e.key)) shift(MOVES[e.key])
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  })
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
        onMove={(move) => {
          if (!disabled) shift(MOVES[move])
        }}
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
                shift(i ? MOVES.ArrowRight : MOVES.ArrowLeft)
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

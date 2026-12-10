import { pitchName, type Midi } from '@/music/pitch.ts'
import {
  isSharp,
  ledgerLines,
  NOTE_GAP,
  noteX,
  staffStep,
  STEP_PX,
  stepY,
  TOP_LINE,
} from '@/staff/layout.ts'
import './Staff.css'

interface Props {
  notes: Midi[]
  className?: string
}

const HEIGHT = 170
const MARGIN = 8
const LINE_STEPS = [0, 2, 4, 6, TOP_LINE]
const HEAD_RX = STEP_PX * 1.3
const LEDGER_HALF = HEAD_RX + 5

function Note({ midi, x }: { midi: Midi; x: number }) {
  const y = stepY(staffStep(midi))
  return (
    <g>
      {ledgerLines(midi).map((step) => (
        <line
          key={step}
          className="staff__ledger"
          x1={x - LEDGER_HALF}
          x2={x + LEDGER_HALF}
          y1={stepY(step)}
          y2={stepY(step)}
        />
      ))}
      {isSharp(midi) && (
        <text className="staff__sharp" x={x - HEAD_RX - 12} y={y} dominantBaseline="central">
          ♯
        </text>
      )}
      <ellipse
        className="staff__head"
        cx={x}
        cy={y}
        rx={HEAD_RX}
        ry={STEP_PX * 0.9}
        transform={`rotate(-20 ${String(x)} ${String(y)})`}
      />
    </g>
  )
}

export function Staff({ notes, className }: Props) {
  const width = noteX(Math.max(notes.length, 2)) - NOTE_GAP / 2 + MARGIN
  const label = notes.length ? `Staff: ${notes.map(pitchName).join(', ')}` : 'Empty staff'
  return (
    <svg
      role="img"
      aria-label={label}
      className={['staff', className].filter(Boolean).join(' ')}
      viewBox={`0 0 ${String(width)} ${String(HEIGHT)}`}
    >
      {LINE_STEPS.map((step) => (
        <line
          key={step}
          className="staff__line"
          x1={MARGIN}
          x2={width - MARGIN}
          y1={stepY(step)}
          y2={stepY(step)}
        />
      ))}
      <text className="staff__clef" x={MARGIN + 2} y={stepY(-2.4)}>
        𝄞
      </text>
      {notes.map((midi, i) => (
        <Note key={i} midi={midi} x={noteX(i)} />
      ))}
    </svg>
  )
}

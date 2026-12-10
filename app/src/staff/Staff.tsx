import { pitchName, type Midi } from '@/music/pitch.ts'
import { isSharp, ledgerLines, noteX, staffStep, STEP_PX, stepY, TOP_LINE } from '@/staff/layout.ts'
import './Staff.css'

const HEIGHT = 170
const MARGIN = 8
const LINE_STEPS = [0, 2, 4, 6, TOP_LINE]
const HEAD_RX = STEP_PX * 1.3

function Note({ midi, x }: { midi: Midi; x: number }) {
  const y = stepY(staffStep(midi))
  return (
    <>
      {ledgerLines(midi).map((step) => (
        <line
          key={step}
          className="staff__ledger"
          x1={x - HEAD_RX - 5}
          x2={x + HEAD_RX + 5}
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
    </>
  )
}

export function Staff({ notes }: { notes: Midi[] }) {
  const width = noteX(Math.max(notes.length, 2) - 0.5) + MARGIN
  const label = notes.length ? `Staff: ${notes.map(pitchName).join(', ')}` : 'Empty staff'
  return (
    <svg
      role="img"
      aria-label={label}
      className="staff"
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

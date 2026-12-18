import { useState, type MouseEvent } from 'react'
import { MAX_PITCH, MIN_PITCH, pitchName, type Midi } from '@/music/pitch.ts'
import {
  isSharp,
  ledgerLines,
  naturalAt,
  noteX,
  staffStep,
  STEP_PX,
  stepY,
  TOP_LINE,
} from '@/staff/layout.ts'
import './Staff.css'

const HEIGHT = 170
const MARGIN = 8
const LINE_STEPS = [0, 2, 4, 6, TOP_LINE]
const HEAD_RX = STEP_PX * 1.3
const SOLUTION_DX = 28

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

interface StaffProps {
  notes: Midi[]
  /** Notes the user edits, drawn after `notes`; clamped to C4..C5. */
  editable?: Midi[]
  onChange?: (next: Midi[]) => void
  /** Called with the index of the editable note that gains focus. */
  onActive?: (i: number) => void
  /** Correct notes, drawn over the editable ones, or beside them where they differ. */
  solution?: Midi[]
}

export function Staff({ notes, editable = [], onChange, onActive, solution = [] }: StaffProps) {
  const [active, setActive] = useState(0)
  const pad = solution.length ? SOLUTION_DX / 2 : 0
  const width = noteX(Math.max(notes.length + editable.length, 2) - 0.5) + MARGIN + pad
  const label = notes.length ? `Staff: ${notes.map(pitchName).join(', ')}` : 'Empty staff'
  const set = (i: number, midi: Midi) => {
    onChange?.(
      editable.map((m, j) => (j === i ? Math.min(MAX_PITCH, Math.max(MIN_PITCH, midi)) : m)),
    )
  }
  const handleClick = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (editable.length) set(active, naturalAt(((e.clientY - rect.top) * HEIGHT) / rect.height))
  }
  return (
    <svg
      role={editable.length ? 'group' : 'img'}
      aria-label={label}
      className="staff"
      viewBox={`0 0 ${String(width)} ${String(HEIGHT)}`}
      onClick={handleClick}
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
      {editable.map((midi, i) => (
        <g
          key={`e${String(i)}`}
          className="staff__note--editable"
          tabIndex={0}
          role="spinbutton"
          aria-label={`Note ${String(notes.length + i + 1)}: ${pitchName(midi)}`}
          aria-valuenow={midi}
          aria-valuemin={MIN_PITCH}
          aria-valuemax={MAX_PITCH}
          aria-valuetext={pitchName(midi)}
          onFocus={() => {
            setActive(i)
            onActive?.(i)
          }}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
            e.preventDefault()
            set(i, midi + (e.key === 'ArrowUp' ? 1 : -1))
          }}
        >
          <Note midi={midi} x={noteX(notes.length + i)} />
        </g>
      ))}
      {solution.map((midi, i) => (
        <g key={`s${String(i)}`} className="staff__note--solution">
          <Note
            midi={midi}
            x={noteX(notes.length + i) + (midi === editable[i] ? 0 : SOLUTION_DX)}
          />
        </g>
      ))}
    </svg>
  )
}

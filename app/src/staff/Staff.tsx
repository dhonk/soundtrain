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
// Monoline J-hook treble clef, drawn on a 12px staff with the bottom line at y=78.
const CLEF_PATH =
  'M29 100 C29 110 43 110 42 98 L36 14 C 36 4 48 6 46 18 C 44 30 22 40 22 60 ' +
  'C 22 76 36 80 44 76 C 54 70 52 56 42 54 C 32 52 28 62 34 68'
const CLEF_SCALE = (stepY(0) - stepY(2)) / 12
const CLEF_TRANSFORM = `translate(${String(MARGIN + 4 - 22 * CLEF_SCALE)} ${String(
  stepY(0) - 78 * CLEF_SCALE,
)}) scale(${String(CLEF_SCALE)})`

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
  /** Correct notes, overlaid on the editable ones; differing editable notes turn red. */
  solution?: Midi[]
}

export function Staff({ notes, editable = [], onChange, onActive, solution = [] }: StaffProps) {
  const [active, setActive] = useState(0)
  const width = noteX(Math.max(notes.length + editable.length, 2) - 0.5) + MARGIN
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
      <path className="staff__clef" d={CLEF_PATH} transform={CLEF_TRANSFORM} />
      {notes.map((midi, i) => (
        <Note key={i} midi={midi} x={noteX(i)} />
      ))}
      {editable.map((midi, i) => (
        <g
          key={`e${String(i)}`}
          className={`staff__note--editable${
            solution.length && midi !== solution[i] ? ' staff__note--wrong' : ''
          }`}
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
          <Note midi={midi} x={noteX(notes.length + i)} />
        </g>
      ))}
    </svg>
  )
}

import { useRef, useState, type PointerEvent } from 'react'
import { MAX_PITCH, MIN_PITCH, pitchName, type Midi } from '@/music/pitch.ts'
import {
  isSharp,
  ledgerLines,
  naturalAt,
  NOTE_GAP,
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
const SWIPE_PX = STEP_PX * 2
const CLEF_PATH =
  'M19 132 C19 142 33 142 32 130 L26 46 C26 36 38 38 36 50 C34 62 12 72 12 92 ' +
  'C12 108 26 112 34 108 C44 102 42 88 32 86 C22 84 18 94 24 100'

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

export type Move = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

interface StaffProps {
  notes: Midi[]
  /** Notes the user edits, drawn after `notes`; clamped to C4..C5. */
  editable?: Midi[]
  onChange?: (next: Midi[]) => void
  /** Called with the index of the editable note that gains focus. */
  onActive?: (i: number) => void
  /** Correct notes, overlaid on the editable ones; differing editable notes turn red. */
  solution?: Midi[]
  /** Called per swipe step on the staff: vertical = natural step, horizontal = sharp/flat. */
  onMove?: (move: Move) => void
}

export function Staff(props: StaffProps) {
  const { notes, editable = [], onChange, onActive, solution = [], onMove } = props
  const [active, setActive] = useState(0)
  const drag = useRef<{ x: number; y: number; place: boolean; axis?: 'x' | 'y' }>(null)
  const width = noteX(Math.max(notes.length + editable.length, 2) - 0.5) + MARGIN
  const correct = solution.length > 0 && editable.every((m, i) => m === solution[i])
  const label = notes.length ? `Staff: ${notes.map(pitchName).join(', ')}` : 'Empty staff'
  const set = (i: number, midi: Midi) => {
    onChange?.(
      editable.map((m, j) => (j === i ? Math.min(MAX_PITCH, Math.max(MIN_PITCH, midi)) : m)),
    )
  }
  const toView = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const scale = HEIGHT / rect.height
    return { x: e.clientX * scale, y: (e.clientY - rect.top) * scale }
  }
  const handleMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return
    const p = toView(e)
    if (!d.axis) {
      if (Math.hypot(p.x - d.x, p.y - d.y) < SWIPE_PX) return
      d.axis = Math.abs(p.x - d.x) > Math.abs(p.y - d.y) ? 'x' : 'y'
      if (d.axis === 'x') onMove?.(p.x > d.x ? 'ArrowRight' : 'ArrowLeft')
    }
    while (d.axis === 'y' && Math.abs(p.y - d.y) >= SWIPE_PX) {
      const up = p.y < d.y
      onMove?.(up ? 'ArrowUp' : 'ArrowDown')
      d.y += up ? -SWIPE_PX : SWIPE_PX
    }
  }
  const handleUp = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current?.place && !drag.current.axis && editable.length) {
      set(active, naturalAt(toView(e).y))
    }
    drag.current = null
  }
  return (
    <svg
      role={editable.length ? 'group' : 'img'}
      aria-label={label}
      className={['staff', editable.length && 'staff--editable', correct && 'staff--correct']
        .filter(Boolean)
        .join(' ')}
      viewBox={`0 0 ${String(width)} ${String(HEIGHT)}`}
      onPointerDown={(e) => {
        const note = (e.target as Element).closest<SVGGElement>('.staff__note--editable')
        const place = !note || note.classList.contains('staff__note--active')
        drag.current = { ...toView(e), place }
        note?.focus()
      }}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={() => {
        drag.current = null
      }}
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
      <path className="staff__clef" d={CLEF_PATH} />
      {notes.map((midi, i) => (
        <Note key={i} midi={midi} x={noteX(i)} />
      ))}
      {editable.map((midi, i) => (
        <g
          key={`e${String(i)}`}
          className={`staff__note--editable${
            i === active && !solution.length ? ' staff__note--active' : ''
          }${solution.length && midi !== solution[i] ? ' staff__note--wrong' : ''}`}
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
        >
          <rect
            fill="transparent"
            x={noteX(notes.length + i) - NOTE_GAP / 2}
            width={NOTE_GAP}
            height={HEIGHT}
          />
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

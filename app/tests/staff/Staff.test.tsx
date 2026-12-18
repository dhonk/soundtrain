import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Staff } from '@/staff/Staff.tsx'
import { staffStep, stepY } from '@/staff/layout.ts'

function renderStaff(notes: number[]) {
  const { container } = render(<Staff notes={notes} />)
  const all = (selector: string) => [...container.querySelectorAll(selector)]
  return { svg: within(container).getByRole('img'), count: (s: string) => all(s).length, all }
}

describe('Staff', () => {
  it('draws five lines, a clef and one head per note', () => {
    const { count } = renderStaff([60, 64, 67])
    expect(count('.staff__line')).toBe(5)
    expect(count('.staff__clef')).toBe(1)
    expect(count('.staff__head')).toBe(3)
  })

  it('draws a sharp only for sharp notes', () => {
    const { count } = renderStaff([61, 62, 66])
    expect(count('.staff__sharp')).toBe(2)
  })

  it('draws ledger lines for notes off the staff', () => {
    expect(renderStaff([64, 77]).count('.staff__ledger')).toBe(0) // E4, F5
    expect(renderStaff([60, 81, 57]).count('.staff__ledger')).toBe(4) // C4, A5, A3
  })

  it('places notes left to right, higher pitches higher', () => {
    const [low = [0, 0], high = [0, 0]] = renderStaff([60, 72])
      .all('.staff__head')
      .map((h) => [Number(h.getAttribute('cx')), Number(h.getAttribute('cy'))] as const)
    expect(high[0]).toBeGreaterThan(low[0])
    expect(high[1]).toBeLessThan(low[1])
  })

  it('labels the pitches, or an empty staff', () => {
    expect(renderStaff([60, 61, 72]).svg).toHaveAccessibleName('Staff: C4, C#4, C5')
    expect(renderStaff([]).svg).toHaveAccessibleName('Empty staff')
  })
})

function renderEditable(editable: number[]) {
  const onChange = vi.fn<(next: number[]) => void>()
  const { container } = render(<Staff notes={[60]} editable={editable} onChange={onChange} />)
  const svg = within(container).getByRole('group')
  svg.getBoundingClientRect = () => ({ top: 0, height: 170 }) as DOMRect // viewBox height
  return { onChange, svg, notes: screen.getAllByRole('spinbutton') }
}

describe('Staff editable notes', () => {
  it('renders focusable, named, distinct notes after the shown ones', () => {
    const { notes } = renderEditable([64, 67])
    expect(notes.map((n) => n.getAttribute('aria-label'))).toEqual(['Note 2: E4', 'Note 3: G4'])
    for (const n of notes) expect(n).toHaveAttribute('tabindex', '0')
  })

  it('moves a note by a semitone with the arrow keys, clamped to C4..C5', () => {
    const { notes, onChange } = renderEditable([64, 72])
    fireEvent.keyDown(notes[0] as Element, { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith([65, 72])
    fireEvent.keyDown(notes[0] as Element, { key: 'ArrowDown' })
    expect(onChange).toHaveBeenLastCalledWith([63, 72])
    fireEvent.keyDown(notes[1] as Element, { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith([64, 72])
    fireEvent.keyDown(notes[1] as Element, { key: 'a' })
    expect(onChange).toHaveBeenCalledTimes(3)
  })

  it('sets the focused note to the clicked natural pitch', () => {
    const { notes, svg, onChange } = renderEditable([64, 64])
    fireEvent.focus(notes[1] as Element)
    fireEvent.click(svg, { clientY: stepY(staffStep(67)) })
    expect(onChange).toHaveBeenLastCalledWith([64, 67])
    fireEvent.click(svg, { clientY: stepY(staffStep(84)) })
    expect(onChange).toHaveBeenLastCalledWith([64, 72])
  })
})

describe('Staff solution', () => {
  it('marks wrong notes and overlays the solution at the same x', () => {
    const { container } = render(<Staff notes={[60]} editable={[64, 67]} solution={[65, 67]} />)
    const cx = (s: string) =>
      [...container.querySelectorAll(`${s} .staff__head`)].map((h) => h.getAttribute('cx'))
    expect(container.querySelectorAll('.staff__note--wrong')).toHaveLength(1)
    expect(cx('.staff__note--wrong')).toEqual(cx('.staff__note--solution').slice(0, 1))
    expect(cx('.staff__note--solution')).toEqual(cx('.staff__note--editable'))
  })
})

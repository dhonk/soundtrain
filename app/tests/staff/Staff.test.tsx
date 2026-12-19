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
  const onMove = vi.fn<(move: string) => void>()
  const { container } = render(
    <Staff notes={[60]} editable={editable} onChange={onChange} onMove={onMove} />,
  )
  const svg = within(container).getByRole('group')
  svg.getBoundingClientRect = () => ({ top: 0, height: 170 }) as DOMRect // viewBox height
  const tap = (target: Element, clientY: number) => {
    fireEvent.pointerDown(target, { clientX: 0, clientY })
    fireEvent.pointerUp(target, { clientX: 0, clientY })
  }
  const swipe = (dx: number, dy: number) => {
    fireEvent.pointerDown(svg, { clientX: 50, clientY: 80 })
    fireEvent.pointerMove(svg, { clientX: 50 + dx, clientY: 80 + dy })
    fireEvent.pointerUp(svg, { clientX: 50 + dx, clientY: 80 + dy })
  }
  return { onChange, onMove, svg, tap, swipe, notes: screen.getAllByRole('spinbutton') }
}

describe('Staff editable notes', () => {
  it('renders focusable, named, distinct notes after the shown ones', () => {
    const { notes } = renderEditable([64, 67])
    expect(notes.map((n) => n.getAttribute('aria-label'))).toEqual(['Note 2: E4', 'Note 3: G4'])
    for (const n of notes) expect(n).toHaveAttribute('tabindex', '0')
  })

  it('sets the focused note to the tapped natural pitch', () => {
    const { notes, svg, tap, onChange } = renderEditable([64, 64])
    fireEvent.focus(notes[1] as Element)
    tap(svg, stepY(staffStep(67)))
    expect(onChange).toHaveBeenLastCalledWith([64, 67])
    tap(svg, stepY(staffStep(84)))
    expect(onChange).toHaveBeenLastCalledWith([64, 72])
  })

  it('selects a note by tapping its column, then places it with another tap', () => {
    const { notes, svg, tap, onChange } = renderEditable([61, 61])
    const [, column = svg] = svg.querySelectorAll('rect')
    expect(column).toHaveAttribute('height', '170')
    tap(column, stepY(staffStep(67)))
    expect(notes[1]).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
    tap(column, stepY(staffStep(67)))
    expect(onChange).toHaveBeenLastCalledWith([61, 67])
  })

  it('maps vertical swipes to natural steps and horizontal ones to sharp/flat', () => {
    const { swipe, onMove, onChange } = renderEditable([64])
    swipe(3, 4)
    swipe(2, -26)
    expect(onMove.mock.calls).toEqual([['ArrowUp'], ['ArrowUp']])
    onMove.mockClear()
    swipe(0, 13)
    swipe(30, -5)
    swipe(-30, 5)
    expect(onMove.mock.calls).toEqual([['ArrowDown'], ['ArrowRight'], ['ArrowLeft']])
    expect(onChange).toHaveBeenCalledOnce()
  })
})

describe('Staff solution', () => {
  it('marks wrong notes and overlays the solution at the same x', () => {
    const { container } = render(<Staff notes={[]} editable={[64, 67]} solution={[65, 67]} />)
    const xs = [...container.querySelectorAll('.staff__head')].map((h) => h.getAttribute('cx'))
    expect(xs.slice(2)).toEqual(xs.slice(0, 2))
    const wrong = screen.getAllByRole('spinbutton').map((n) => n.matches('.staff__note--wrong'))
    expect(wrong).toEqual([true, false])
    expect(container.querySelector('.staff__note--active')).toBeNull()
  })

  it('makes the notes jump only when every note is correct', () => {
    const { rerender } = render(<Staff notes={[]} editable={[64, 67]} />)
    const staff = screen.getByRole('group')
    expect(staff).not.toHaveClass('staff--correct')
    rerender(<Staff notes={[]} editable={[64, 67]} solution={[65, 67]} />)
    expect(staff).not.toHaveClass('staff--correct')
    rerender(<Staff notes={[]} editable={[64, 67]} solution={[64, 67]} />)
    expect(staff).toHaveClass('staff--correct')
  })
})

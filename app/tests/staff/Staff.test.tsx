import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Staff } from '@/staff/Staff.tsx'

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

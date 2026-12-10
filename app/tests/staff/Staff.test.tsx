import { render, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Staff } from '@/staff/Staff.tsx'

function renderStaff(notes: number[]) {
  const { container } = render(<Staff notes={notes} className="extra" />)
  const count = (selector: string) => container.querySelectorAll(selector).length
  return { svg: within(container).getByRole('img'), count }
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
    const { container } = render(<Staff notes={[60, 72]} />)
    const heads = [...container.querySelectorAll('.staff__head')]
    const [low, high] = heads.map((h) => ({
      x: Number(h.getAttribute('cx')),
      y: Number(h.getAttribute('cy')),
    }))
    expect(high?.x).toBeGreaterThan(low?.x ?? Infinity)
    expect(high?.y).toBeLessThan(low?.y ?? -Infinity)
  })

  it('labels the pitches and applies the class', () => {
    const { svg } = renderStaff([60, 61, 72])
    expect(svg).toHaveAccessibleName('Staff: C4, C#4, C5')
    expect(svg).toHaveClass('staff', 'extra')
  })

  it('labels an empty staff', () => {
    expect(renderStaff([]).svg).toHaveAccessibleName('Empty staff')
  })
})

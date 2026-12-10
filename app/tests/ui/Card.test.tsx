import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Card } from '@/ui/Card.tsx'

describe('Card', () => {
  it('renders its children', () => {
    render(<Card>Intervals</Card>)
    expect(screen.getByText('Intervals')).toHaveClass('card')
  })

  it('passes through class and attributes', () => {
    render(
      <Card className="extra" aria-label="score">
        42
      </Card>,
    )
    expect(screen.getByLabelText('score')).toHaveClass('card', 'extra')
  })
})

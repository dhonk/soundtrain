import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Card } from '@/ui/Card.tsx'

describe('Card', () => {
  it('passes through class and attributes', () => {
    render(
      <Card className="extra" aria-label="score">
        42
      </Card>,
    )
    expect(screen.getByLabelText('score')).toHaveClass('card', 'extra')
  })
})

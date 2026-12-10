import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '@/ui/Button.tsx'

describe('Button', () => {
  it('calls onClick when clicked', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Play</Button>)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('defaults to primary and type button', () => {
    render(<Button>Go</Button>)
    const button = screen.getByRole('button', { name: 'Go' })
    expect(button).toHaveClass('button', 'button--primary')
    expect(button).toHaveAttribute('type', 'button')
  })

  it('applies the ghost variant and extra class', () => {
    render(
      <Button variant="ghost" className="extra">
        Skip
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Skip' })).toHaveClass('button--ghost', 'extra')
  })

  it('does not fire onClick when disabled', () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Off
      </Button>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Off' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})

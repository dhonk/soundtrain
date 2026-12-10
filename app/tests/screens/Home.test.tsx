import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { scores } from '@/api/client.ts'
import { Home } from '@/screens/Home.tsx'

vi.mock('@/api/client.ts', () => ({ scores: vi.fn() }))

const mockScores = vi.mocked(scores)

const card = (name: string): HTMLElement => {
  const heading = screen.getByRole('heading', { name })
  const article = heading.closest('article')
  if (article === null) throw new Error(`no card for ${name}`)
  return article
}

describe('Home', () => {
  beforeEach(() => {
    mockScores.mockReset()
  })

  it('renders stats per category, with placeholders before any attempts', async () => {
    mockScores.mockResolvedValue([
      { category: 'interval', attempts: 4, correct: 3, streak: 2, best_streak: 5 },
    ])
    render(<Home onPlay={vi.fn()} />)
    const interval = within(card('Intervals'))
    expect(await interval.findByText('75%')).toBeInTheDocument()
    expect(interval.getByText('2')).toBeInTheDocument()
    expect(interval.getByText('5')).toBeInTheDocument()
    const chord = within(card('Chords'))
    expect(chord.getByText('—')).toBeInTheDocument()
    expect(chord.getAllByText('0')).toHaveLength(2)
  })

  it('shows loading, then hides it', async () => {
    mockScores.mockResolvedValue([])
    render(<Home onPlay={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    expect(await screen.findAllByText('—')).toHaveLength(4)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows an error when scores fail', async () => {
    mockScores.mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Home onPlay={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn.t load/i)
    expect(logged).toHaveBeenCalled()
    logged.mockRestore()
  })

  it('calls onPlay with the category from a focusable button', async () => {
    mockScores.mockResolvedValue([])
    const onPlay = vi.fn()
    render(<Home onPlay={onPlay} />)
    const button = screen.getByRole('button', { name: /harmony/i })
    button.focus()
    expect(button).toHaveFocus()
    fireEvent.click(button)
    expect(onPlay).toHaveBeenCalledWith('harmony')
    await screen.findAllByText('—')
  })
})

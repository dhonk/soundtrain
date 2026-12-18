import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { leaderboard, scores } from '@/api/client.ts'
import { Home } from '@/screens/Home.tsx'

vi.mock('@/api/client.ts', () => ({ scores: vi.fn(), leaderboard: vi.fn() }))

const mockScores = vi.mocked(scores)
const mockLeaderboard = vi.mocked(leaderboard)

const card = (name: string): HTMLElement => {
  const heading = screen.getByRole('heading', { name })
  const card = heading.closest<HTMLElement>('.card')
  if (card === null) throw new Error(`no card for ${name}`)
  return card
}

describe('Home', () => {
  beforeEach(() => {
    mockScores.mockReset()
    mockLeaderboard.mockReset().mockResolvedValue([])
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

  it('calls onPlay with the category', async () => {
    mockScores.mockResolvedValue([])
    const onPlay = vi.fn()
    render(<Home onPlay={onPlay} />)
    fireEvent.click(screen.getByRole('button', { name: /harmony/i }))
    expect(onPlay).toHaveBeenCalledWith('harmony')
    await screen.findAllByText('—')
  })

  it('lists leaderboard entries in order', async () => {
    mockScores.mockResolvedValue([])
    mockLeaderboard.mockResolvedValue([
      { username: 'ann', correct: 9 },
      { username: 'bob', correct: 4 },
    ])
    render(<Home onPlay={vi.fn()} />)
    const rows = await within(card('Leaderboard')).findAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual(['1ann9', '2bob4'])
  })

  it('shows an empty leaderboard message', async () => {
    mockScores.mockResolvedValue([])
    render(<Home onPlay={vi.fn()} />)
    expect(await within(card('Leaderboard')).findByText('No scores yet')).toBeInTheDocument()
  })

  it('shows a leaderboard error without breaking the score cards', async () => {
    mockScores.mockResolvedValue([])
    mockLeaderboard.mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Home onPlay={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/leaderboard/i)
    expect(screen.getAllByText('—')).toHaveLength(4)
    logged.mockRestore()
  })
})

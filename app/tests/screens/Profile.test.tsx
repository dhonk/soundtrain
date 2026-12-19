import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { scores } from '@/api/client.ts'
import { Profile } from '@/screens/Profile.tsx'

vi.mock('@/api/client.ts', () => ({ scores: vi.fn() }))

const mockScores = vi.mocked(scores)

const stat = (label: string): string | null =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent ?? null

describe('Profile', () => {
  beforeEach(() => {
    mockScores.mockReset().mockResolvedValue([])
  })

  it('shows the username', async () => {
    render(<Profile username="ada" onBack={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'ada' })).toBeInTheDocument()
    await screen.findByRole('table')
  })

  it('renders totals and per-category rows', async () => {
    mockScores.mockResolvedValue([
      { category: 'interval', attempts: 4, correct: 3, streak: 2, best_streak: 5 },
      { category: 'chord', attempts: 6, correct: 2, streak: 0, best_streak: 7 },
    ])
    render(<Profile username="ada" onBack={vi.fn()} />)
    const table = await screen.findByRole('table')
    expect(stat('Answered')).toBe('10')
    expect(stat('Correct')).toBe('5')
    expect(stat('Accuracy')).toBe('50%')
    expect(stat('Best streak')).toBe('7')
    const cells = (name: string) =>
      within(within(table).getByRole('row', { name: new RegExp(name) }))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    expect(cells('Intervals')).toEqual(['4', '75%', '5'])
    expect(cells('Chords')).toEqual(['6', '33%', '7'])
    expect(cells('Melody')).toEqual(['0', '—', '0'])
  })

  it('shows loading, then hides it', async () => {
    render(<Profile username="ada" onBack={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    await screen.findByRole('table')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows an error when scores fail', async () => {
    mockScores.mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Profile username="ada" onBack={vi.fn()} />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn.t load/i)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(logged).toHaveBeenCalled()
    logged.mockRestore()
  })

  it('calls onBack', async () => {
    const onBack = vi.fn()
    render(<Profile username="ada" onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onBack).toHaveBeenCalledOnce()
    await screen.findByRole('table')
  })
})

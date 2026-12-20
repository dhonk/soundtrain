import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { friends, rounds, scores } from '@/api/client.ts'
import { Profile } from '@/screens/Profile.tsx'

vi.mock('@/api/client.ts', () => ({ scores: vi.fn(), rounds: vi.fn(), friends: vi.fn() }))

const mockScores = vi.mocked(scores)
const mockRounds = vi.mocked(rounds)

const stat = (label: string): string | null =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent ?? null

describe('Profile', () => {
  beforeEach(() => {
    mockScores.mockReset().mockResolvedValue([])
    mockRounds.mockReset().mockResolvedValue([])
    vi.mocked(friends).mockResolvedValue({ friends: [], incoming: [], outgoing: [] })
  })

  it('switches tabs', async () => {
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    const tab = (name: string) => screen.getByRole('tab', { name })
    expect(tab('Stats')).toHaveAttribute('aria-selected', 'true')
    await screen.findByRole('table')
    fireEvent.click(tab('Friends'))
    expect(tab('Friends')).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByText('No friends yet.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    fireEvent.click(tab('Account'))
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Change password')
  })

  it('shows the username', async () => {
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    expect(screen.getByRole('heading', { name: 'ada' })).toBeInTheDocument()
    await screen.findByRole('table')
  })

  it('renders totals and per-category rows', async () => {
    mockScores.mockResolvedValue([
      { category: 'interval', attempts: 4, correct: 3, streak: 2, best_streak: 5 },
      { category: 'chord', attempts: 6, correct: 2, streak: 0, best_streak: 7 },
    ])
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    const table = await screen.findByRole('table')
    expect(stat('Answered')).toBe('10')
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

  it('lists recent rounds', async () => {
    const finished = '2026-12-18T20:15:00Z'
    mockRounds.mockResolvedValue([
      { id: 2, category: 'melody', correct: 7, total: 10, finished_at: finished },
      { id: 1, category: 'chord', correct: 10, total: 10, finished_at: finished },
    ])
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    const list = await screen.findByRole('list', { name: 'Recent rounds' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Melody')
    expect(items[0]).toHaveTextContent('7/10')
    expect(items[0]?.querySelector('time')).toHaveAttribute('datetime', finished)
    expect(items[1]).toHaveTextContent('Chords')
    expect(items[1]).toHaveTextContent('10/10')
  })

  it('shows an empty state without rounds', async () => {
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    expect(await screen.findByText('No rounds yet.')).toBeInTheDocument()
  })

  it('shows loading, then hides it', async () => {
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    await screen.findByRole('table')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows an error when scores fail', async () => {
    mockScores.mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <Profile
        username="ada"
        hasPassword
        onPasswordSet={vi.fn()}
        onBack={vi.fn()}
        onDeleted={vi.fn()}
      />,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn.t load/i)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(logged).toHaveBeenCalled()
    logged.mockRestore()
  })
})

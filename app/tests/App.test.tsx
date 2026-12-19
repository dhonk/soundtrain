import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError, deleteAccount, logout, me } from '@/api/client.ts'
import App from '@/App.tsx'

vi.mock('@/api/client.ts', async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import('@/api/client.ts')>()).ApiError,
  me: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
  scores: vi.fn().mockResolvedValue([]),
  rounds: vi.fn().mockResolvedValue([]),
  leaderboard: vi.fn().mockResolvedValue([]),
  deleteAccount: vi.fn().mockResolvedValue(undefined),
  createQuestion: vi.fn(() => new Promise(() => undefined)),
}))
vi.mock('@/audio/player.ts', () => ({ play: vi.fn(), playFeedback: vi.fn() }))

const user = { id: 1, username: 'ada' }

describe('App', () => {
  it('shows Auth when signed out', async () => {
    vi.mocked(me).mockRejectedValue(new ApiError(401, 'unauthorized'))
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows an alert on other errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(me).mockRejectedValue(new ApiError(500, 'boom'))
    render(<App />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('shows Home and the user when signed in', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    expect(await screen.findByRole('button', { name: 'ada' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play Chords' })).toBeInTheDocument()
  })

  it('returns Home from Profile and Game via the wordmark', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'ada' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }))
    expect(await screen.findByRole('heading', { name: 'ada' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'soundtrain' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Play Chords' }))
    expect(await screen.findByRole('heading', { name: 'Chords' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'soundtrain' }))
    expect(await screen.findByRole('button', { name: 'Play Chords' })).toBeInTheDocument()
  })

  it('opens Profile from the user menu and goes back Home', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'ada' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }))
    expect(await screen.findByRole('heading', { name: 'ada' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByRole('button', { name: 'Play Chords' })).toBeInTheDocument()
  })

  it('returns to Auth on sign out', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'ada' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(logout).toHaveBeenCalledOnce()
  })

  it('returns to Auth after deleting the account', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'ada' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Profile' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Delete account…' }))
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'pw' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(deleteAccount).toHaveBeenCalledWith('pw')
  })
})

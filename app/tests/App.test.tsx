import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, logout, me, scores } from '@/api/client.ts'
import App from '@/App.tsx'

vi.mock('@/api/client.ts', async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import('@/api/client.ts')>()).ApiError,
  me: vi.fn(),
  logout: vi.fn(),
  scores: vi.fn(),
}))

const user = { id: 1, username: 'ada' }

describe('App', () => {
  beforeEach(() => {
    vi.mocked(me).mockReset()
    vi.mocked(logout).mockReset().mockResolvedValue(undefined)
    vi.mocked(scores).mockReset().mockResolvedValue([])
  })

  it('shows Auth when signed out', async () => {
    vi.mocked(me).mockRejectedValue(new ApiError(401, 'unauthorized'))
    render(<App />)
    expect(screen.getByRole('heading', { name: 'soundtrain' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows an alert on other errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(me).mockRejectedValue(new ApiError(500, 'boom'))
    render(<App />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('shows Home and the user when signed in, with a placeholder per category', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    expect(await screen.findByText('ada')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Play Chords' }))
    expect(screen.getByRole('heading', { name: 'chord' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('button', { name: 'Play Chords' })).toBeInTheDocument()
  })

  it('returns to Auth on sign out', async () => {
    vi.mocked(me).mockResolvedValue(user)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(logout).toHaveBeenCalledOnce()
    expect(screen.queryByText('ada')).not.toBeInTheDocument()
  })
})

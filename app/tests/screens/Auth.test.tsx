import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, googleEnabled, login, register } from '@/api/client.ts'
import { Auth } from '@/screens/Auth.tsx'

vi.mock('@/api/client.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client.ts')>()),
  googleEnabled: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
}))

const user = { id: 1, username: 'ann' }

function fillAndSubmit(button: string) {
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'ann' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } })
  fireEvent.click(screen.getByRole('button', { name: button }))
}

describe('Auth', () => {
  beforeEach(() => {
    vi.mocked(login).mockReset()
    vi.mocked(register).mockReset()
    vi.mocked(googleEnabled).mockResolvedValue({ enabled: false })
  })

  it('shows the Google link when enabled', async () => {
    vi.mocked(googleEnabled).mockResolvedValue({ enabled: true })
    render(<Auth onSignedIn={vi.fn()} />)
    const link = await screen.findByRole('link', { name: 'Continue with Google' })
    expect(link).toHaveAttribute('href', '/api/auth/google')
  })

  it.each([
    ['disabled', () => vi.mocked(googleEnabled).mockResolvedValue({ enabled: false })],
    ['the fetch fails', () => vi.mocked(googleEnabled).mockRejectedValue(new TypeError('x'))],
  ])('hides the Google link when %s', async (_, setup) => {
    setup()
    render(<Auth onSignedIn={vi.fn()} />)
    await vi.waitFor(() => {
      expect(googleEnabled).toHaveBeenCalled()
    })
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('signs in and calls onSignedIn', async () => {
    vi.mocked(login).mockResolvedValue(user)
    const onSignedIn = vi.fn()
    render(<Auth onSignedIn={onSignedIn} />)
    fillAndSubmit('Sign in')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled()
    await vi.waitFor(() => {
      expect(onSignedIn).toHaveBeenCalledWith(user)
    })
    expect(login).toHaveBeenCalledWith('ann', 'secret')
  })

  it('toggles to register mode and registers', async () => {
    vi.mocked(register).mockResolvedValue(user)
    const onSignedIn = vi.fn()
    render(<Auth onSignedIn={onSignedIn} />)
    fireEvent.click(screen.getByRole('button', { name: 'Need an account? Register' }))
    expect(screen.getByRole('heading')).toHaveTextContent('Create account')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password')
    fillAndSubmit('Register')
    await vi.waitFor(() => {
      expect(onSignedIn).toHaveBeenCalledWith(user)
    })
    expect(register).toHaveBeenCalledWith('ann', 'secret')
    expect(login).not.toHaveBeenCalled()
  })

  it.each([
    [new ApiError(401, ''), 'Wrong username or password.'],
    [new ApiError(409, ''), 'That username is taken.'],
    [new ApiError(422, ''), 'Invalid username or password.'],
    [new ApiError(500, ''), 'Something went wrong. Try again.'],
    [new TypeError('network'), 'Something went wrong. Try again.'],
  ])('shows the message for %o', async (error, message) => {
    vi.mocked(login).mockRejectedValue(error)
    const onSignedIn = vi.fn()
    render(<Auth onSignedIn={onSignedIn} />)
    fillAndSubmit('Sign in')
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    expect(onSignedIn).not.toHaveBeenCalled()
  })
})

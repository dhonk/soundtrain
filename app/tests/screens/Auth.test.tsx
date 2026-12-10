import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, login, register } from '@/api/client.ts'
import { Auth } from '@/screens/Auth.tsx'

vi.mock('@/api/client.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/client.ts')>()),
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
    [401, 'Wrong username or password.'],
    [409, 'That username is taken.'],
    [422, 'Invalid username or password.'],
    [500, 'Something went wrong. Try again.'],
  ])('shows the message for status %i', async (status, message) => {
    vi.mocked(login).mockRejectedValue(new ApiError(status, 'failed'))
    const onSignedIn = vi.fn()
    render(<Auth onSignedIn={onSignedIn} />)
    fillAndSubmit('Sign in')
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    expect(onSignedIn).not.toHaveBeenCalled()
  })

  it('shows the generic message for non-API errors', async () => {
    vi.mocked(login).mockRejectedValue(new TypeError('network'))
    render(<Auth onSignedIn={vi.fn()} />)
    fillAndSubmit('Sign in')
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
  })
})
